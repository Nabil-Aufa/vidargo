use super::*;

/// The other tests approve every signature. These check whose signature each
/// call actually asks for.
fn signer(w: &World) -> Address {
    let auths = w.env.auths();
    assert_eq!(auths.len(), 1);
    auths[0].0.clone()
}

#[test]
fn each_step_needs_the_right_party() {
    let w = world();
    let id = w.app.offer(&w.creator, &w.terms());
    assert_eq!(signer(&w), w.creator);
    w.app.fund(&id, &w.brand, &w.text("jNQXAC9IVRw"));
    assert_eq!(signer(&w), w.brand);
    w.app.start(&id);
    assert_eq!(signer(&w), w.creator);
    w.day(5);
    w.app.withdraw(&id);
    assert_eq!(signer(&w), w.creator);
    w.app.report_down(&id);
    assert_eq!(signer(&w), w.brand);
    w.app.contest(&id, &w.text("https://example.org/ad"));
    assert_eq!(signer(&w), w.creator);
    w.app.resolve(&id, &false, &0);
    assert_eq!(signer(&w), w.mediator);
    w.day(40);
    w.app.settle(&id);
    assert!(w.env.auths().is_empty());
}

#[test]
fn nothing_moves_without_a_signature() {
    let w = world();
    let id = w.active();
    w.day(5);
    w.env.set_auths(&[]);
    assert!(w.app.try_withdraw(&id).is_err());
    assert!(w.app.try_report_down(&id).is_err());
    assert!(w.app.try_contest(&id, &w.text("x")).is_err());
    assert!(w.app.try_resolve(&id, &true, &0).is_err());
}
