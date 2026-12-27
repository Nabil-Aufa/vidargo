use super::*;

/// Deterministic pseudo-random walk over many licence histories. Whatever
/// happens, every locked unit ends up with exactly one party.
#[test]
fn money_is_conserved_across_random_histories() {
    let mut seed: u64 = 7;
    let mut next = |bound: u64| {
        seed = seed
            .wrapping_mul(6364136223846793005)
            .wrapping_add(1442695040888963407);
        (seed >> 33) % bound
    };
    for _ in 0..60 {
        let w = world();
        let mut terms = w.terms();
        terms.fee = 1 + next(1_000_000_007) as i128;
        terms.deposit = 1 + next(500_000_003) as i128;
        terms.overtime_rate = 1 + next(terms.deposit as u64) as i128;
        let locked = terms.fee + terms.deposit;
        let id = w.app.offer(&w.creator, &terms);
        w.app.fund(&id, &w.brand, &w.text("jNQXAC9IVRw"));
        w.app.start(&id);

        let mut now = T0;
        for _ in 0..12 {
            now += 1 + next(6 * DAY);
            w.env.ledger().set_timestamp(now);
            let before = w.app.balance(&id);
            assert!(before.withdrawable >= 0 && before.refundable >= 0);
            match next(5) {
                0 => {
                    let _ = w.app.try_withdraw(&id);
                }
                1 => {
                    let _ = w.app.try_report_down(&id);
                }
                2 => {
                    let _ = w.app.try_contest(&id, &w.text("https://example.org/ad"));
                }
                3 => {
                    let penalty = next(1 + before.refundable as u64 / 2) as i128;
                    let _ = w.app.try_resolve(&id, &(next(2) == 0), &penalty);
                }
                _ => {
                    let _ = w.app.try_settle(&id);
                }
            }
            assert!(w.app.balance(&id).withdrawable >= 0);
        }

        let _ = w.app.try_report_down(&id);
        w.env.ledger().set_timestamp(now + 400 * DAY);
        let _ = w.app.try_settle(&id);
        assert_eq!(w.app.licence(&id).status, Status::Settled);
        let _ = w.app.try_collect_platform_fees();

        let paid_out = w.usdc.balance(&w.creator) + w.usdc.balance(&w.treasury);
        let returned = w.usdc.balance(&w.brand) - (1_000 * USDC - locked);
        assert_eq!(paid_out + returned, locked);
        assert!(returned <= terms.deposit);
        assert_eq!(w.usdc.balance(&w.app.address), 0);
    }
}

#[test]
fn licences_do_not_share_money() {
    let w = world();
    let first = w.active();
    let second = w.active();
    w.day(400);
    w.app.settle(&first);
    assert_eq!(
        w.usdc.balance(&w.app.address),
        150 * USDC + 150 * USDC / 100
    );
    assert_eq!(w.app.balance(&second).withdrawable, 150 * USDC);
}

#[test]
fn a_blocked_creator_cannot_hold_the_refund_hostage() {
    let w = world();
    let id = w.active();
    w.day(31);
    w.app.report_down(&id);
    w.day(40);
    let issuer = StellarAssetClient::new(&w.env, &w.usdc.address);
    issuer.set_authorized(&w.creator, &false);
    w.app.settle(&id);
    assert_eq!(w.usdc.balance(&w.brand), 895 * USDC);
    assert_eq!(w.usdc.balance(&w.creator), 0);

    issuer.set_authorized(&w.creator, &true);
    w.app.withdraw(&id);
    assert_eq!(w.usdc.balance(&w.creator), net(105 * USDC));
}

#[test]
fn platform_cut_goes_to_the_treasury() {
    let w = world();
    let id = w.active();
    w.day(30);
    w.app.withdraw(&id);
    assert_eq!(w.app.collect_platform_fees(), USDC);
    assert_eq!(w.usdc.balance(&w.treasury), USDC);
}
