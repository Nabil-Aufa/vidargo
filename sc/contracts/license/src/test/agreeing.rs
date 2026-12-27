use super::*;

#[test]
fn funding_locks_fee_and_deposit() {
    let w = world();
    let id = w.funded();
    assert_eq!(w.usdc.balance(&w.brand), 850 * USDC);
    assert_eq!(w.usdc.balance(&w.app.address), 150 * USDC);
    assert_eq!(w.app.licence(&id).status, Status::Funded);
}

#[test]
fn term_starts_only_when_creator_confirms() {
    let w = world();
    let id = w.funded();
    w.day(2);
    assert_eq!(w.app.balance(&id).withdrawable, 0);
    w.app.start(&id);
    assert_eq!(w.app.licence(&id).ends_at, T0 + 32 * DAY);
}

#[test]
fn cancelling_before_start_refunds_everything() {
    let w = world();
    let by_brand = w.funded();
    w.app.cancel(&by_brand, &w.brand);
    let by_creator = w.funded();
    w.app.cancel(&by_creator, &w.creator);
    assert_eq!(w.usdc.balance(&w.brand), 1_000 * USDC);
    assert_eq!(w.usdc.balance(&w.app.address), 0);
}

#[test]
fn cannot_cancel_after_start_or_as_a_stranger() {
    let w = world();
    let id = w.funded();
    let stranger = Address::generate(&w.env);
    assert_eq!(
        w.app.try_cancel(&id, &stranger),
        Err(Ok(Error::WrongStatus))
    );
    w.app.start(&id);
    assert_eq!(w.app.try_cancel(&id, &w.brand), Err(Ok(Error::WrongStatus)));
}

#[test]
fn an_offer_is_funded_once() {
    let w = world();
    let id = w.funded();
    assert_eq!(
        w.app.try_fund(&id, &w.brand, &w.text("jNQXAC9IVRw")),
        Err(Ok(Error::WrongStatus))
    );
}

#[test]
fn rejects_malformed_video_ids() {
    let w = world();
    let id = w.app.offer(&w.creator, &w.terms());
    for bad in ["", "short", "jNQXAC9IVR&", "jNQXAC9IVRwX"] {
        assert_eq!(
            w.app.try_fund(&id, &w.brand, &w.text(bad)),
            Err(Ok(Error::InvalidVideo))
        );
    }
}

#[test]
fn mediator_must_be_a_third_party() {
    let w = world();
    let mut terms = w.terms();
    terms.mediator = w.creator.clone();
    assert_eq!(
        w.app.try_offer(&w.creator, &terms),
        Err(Ok(Error::PartiesMustDiffer))
    );
    terms.mediator = w.brand.clone();
    let id = w.app.offer(&w.creator, &terms);
    assert_eq!(
        w.app.try_fund(&id, &w.brand, &w.text("jNQXAC9IVRw")),
        Err(Ok(Error::PartiesMustDiffer))
    );
}

#[test]
fn rejects_terms_that_cannot_work() {
    let w = world();
    let good = w.terms();
    let bad = [
        Terms {
            fee: 0,
            ..good.clone()
        },
        Terms {
            fee: -1,
            ..good.clone()
        },
        Terms {
            deposit: 0,
            ..good.clone()
        },
        Terms {
            overtime_rate: 51 * USDC,
            ..good.clone()
        },
        Terms {
            term_secs: 0,
            ..good.clone()
        },
        Terms {
            period_secs: 0,
            ..good.clone()
        },
        Terms {
            challenge_secs: 0,
            ..good.clone()
        },
        Terms {
            platforms: 0,
            ..good.clone()
        },
        Terms {
            platforms: 8,
            ..good.clone()
        },
        Terms {
            title: w.text(""),
            ..good
        },
    ];
    for terms in bad {
        assert_eq!(
            w.app.try_offer(&w.creator, &terms),
            Err(Ok(Error::InvalidTerms))
        );
    }
}
