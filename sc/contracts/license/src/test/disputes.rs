use super::*;

const LINK: &str = "https://www.facebook.com/ads/library/?id=1";

fn closed_on_day_34(w: &World) -> u32 {
    let id = w.active();
    w.day(34);
    w.app.report_down(&id);
    id
}

#[test]
fn a_false_report_is_charged_as_if_the_meter_never_stopped() {
    let w = world();
    let id = closed_on_day_34(&w);
    w.day(35);
    w.app.contest(&id, &w.text(LINK));
    w.day(36);
    w.app.resolve(&id, &true, &0);
    assert_eq!(w.app.balance(&id).overtime, 30 * USDC);
    assert_eq!(w.app.balance(&id).settles_at, None);
}

#[test]
fn a_rejected_dispute_lets_the_closing_stand() {
    let w = world();
    let id = closed_on_day_34(&w);
    w.day(35);
    w.app.contest(&id, &w.text(LINK));
    w.day(38);
    assert_eq!(w.app.try_settle(&id), Err(Ok(Error::DisputeOpen)));
    w.app.resolve(&id, &false, &0);
    w.app.settle(&id);
    assert_eq!(w.usdc.balance(&w.brand), 880 * USDC);
}

#[test]
fn a_silent_mediator_cannot_lock_the_money() {
    let w = world();
    let id = closed_on_day_34(&w);
    w.day(35);
    w.app.contest(&id, &w.text(LINK));
    w.day(42);
    assert_eq!(w.app.try_resolve(&id, &true, &0), Err(Ok(Error::NoDispute)));
    w.app.settle(&id);
    assert_eq!(w.usdc.balance(&w.brand), 880 * USDC);
}

#[test]
fn a_closing_is_contested_once_and_in_time() {
    let w = world();
    let id = closed_on_day_34(&w);
    w.app.contest(&id, &w.text(LINK));
    assert_eq!(
        w.app.try_contest(&id, &w.text(LINK)),
        Err(Ok(Error::DisputeOpen))
    );
    w.app.resolve(&id, &false, &0);
    assert_eq!(
        w.app.try_contest(&id, &w.text(LINK)),
        Err(Ok(Error::AlreadyContested))
    );

    let late = closed_on_day_34(&w);
    let settles_at = w.app.balance(&late).settles_at.unwrap();
    w.env.ledger().set_timestamp(settles_at);
    assert_eq!(
        w.app.try_contest(&late, &w.text(LINK)),
        Err(Ok(Error::ContestWindowOver))
    );
}

#[test]
fn use_outside_the_licence_is_penalised_during_the_term() {
    let w = world();
    let id = w.active();
    w.day(10);
    w.app.contest(&id, &w.text(LINK));
    w.app.resolve(&id, &false, &(15 * USDC));
    let balance = w.app.balance(&id);
    assert_eq!(balance.penalty, 15 * USDC);
    assert_eq!(balance.refundable, 35 * USDC);
    // The penalty leaves less deposit for overtime.
    w.day(100);
    assert_eq!(w.app.balance(&id).overtime, 35 * USDC);
}

#[test]
fn a_penalty_cannot_exceed_the_deposit_left() {
    let w = world();
    let id = closed_on_day_34(&w);
    w.app.contest(&id, &w.text(LINK));
    for bad in [-1, 30 * USDC + 1] {
        assert_eq!(
            w.app.try_resolve(&id, &false, &bad),
            Err(Ok(Error::InvalidPenalty))
        );
    }
    w.app.resolve(&id, &false, &(30 * USDC));
    assert_eq!(w.app.balance(&id).refundable, 0);
}

#[test]
fn evidence_is_required() {
    let w = world();
    let id = closed_on_day_34(&w);
    assert_eq!(
        w.app.try_contest(&id, &w.text("")),
        Err(Ok(Error::InvalidEvidence))
    );
}
