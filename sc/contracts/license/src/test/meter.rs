use super::*;

#[test]
fn fee_streams_over_the_term() {
    let w = world();
    let id = w.active();
    w.day(15);
    assert_eq!(w.app.withdraw(&id), net(50 * USDC));
    assert_eq!(w.usdc.balance(&w.creator), net(50 * USDC));
    assert_eq!(w.app.try_withdraw(&id), Err(Ok(Error::NothingToWithdraw)));
    w.day(30);
    w.app.withdraw(&id);
    assert_eq!(w.usdc.balance(&w.creator), net(100 * USDC));
}

#[test]
fn no_overtime_until_the_term_is_over() {
    let w = world();
    let id = w.active();
    w.day(30);
    assert_eq!(w.app.balance(&id).overtime, 0);
    w.day(31);
    assert_eq!(w.app.balance(&id).overtime, 5 * USDC);
}

#[test]
fn overtime_is_charged_by_the_second() {
    let w = world();
    let id = w.active();
    w.env.ledger().set_timestamp(T0 + 30 * DAY + DAY / 2);
    assert_eq!(w.app.balance(&id).overtime, 5 * USDC / 2);
}

#[test]
fn a_silent_brand_loses_the_deposit_and_nothing_more() {
    let w = world();
    let id = w.active();
    w.day(400);
    let balance = w.app.balance(&id);
    assert_eq!(balance.overtime, 50 * USDC);
    assert_eq!(balance.refundable, 0);
    w.app.settle(&id);
    assert_eq!(w.usdc.balance(&w.creator), net(150 * USDC));
    assert_eq!(w.usdc.balance(&w.brand), 850 * USDC);
}
