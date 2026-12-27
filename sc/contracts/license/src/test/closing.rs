use super::*;

#[test]
fn four_days_late_costs_twenty() {
    let w = world();
    let id = w.active();
    w.day(34);
    w.app.report_down(&id);
    w.day(37);
    w.app.settle(&id);
    assert_eq!(w.usdc.balance(&w.creator), net(120 * USDC));
    assert_eq!(w.usdc.balance(&w.brand), 880 * USDC);
}

#[test]
fn the_meter_stays_stopped_after_a_report() {
    let w = world();
    let id = w.active();
    w.day(34);
    w.app.report_down(&id);
    w.day(36);
    assert_eq!(w.app.balance(&id).overtime, 20 * USDC);
    assert_eq!(w.app.try_report_down(&id), Err(Ok(Error::AlreadyClosed)));
}

#[test]
fn cannot_settle_inside_the_contest_window() {
    let w = world();
    let id = w.active();
    w.day(34);
    assert_eq!(w.app.try_settle(&id), Err(Ok(Error::NotClosed)));
    w.app.report_down(&id);
    w.env.ledger().set_timestamp(T0 + 37 * DAY - 1);
    assert_eq!(w.app.try_settle(&id), Err(Ok(Error::TooEarly)));
}

#[test]
fn closing_early_pays_the_full_fee_but_holds_the_deposit_until_the_term_ends() {
    let w = world();
    let id = w.active();
    w.day(10);
    w.app.report_down(&id);
    w.day(20);
    assert_eq!(w.app.try_settle(&id), Err(Ok(Error::TooEarly)));
    w.day(30);
    w.app.settle(&id);
    assert_eq!(w.usdc.balance(&w.creator), net(100 * USDC));
    assert_eq!(w.usdc.balance(&w.brand), 900 * USDC);
}
