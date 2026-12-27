//! Uses two claims that Reclaim's public attestor really signed on
//! 2026-12-27 about the video below: first while it was private, then after it
//! was made watchable again. Both read the YouTube Data API.

use soroban_sdk::{Bytes, BytesN};

use super::*;

const VIDEO: &str = "fMW37wi1F74";
const GONE_AT: u64 = 1_798_389_752;
const LIVE_AT: u64 = 1_798_390_026;
const ATTESTOR: [u8; 20] = hex("244897572368eadf65bfbc5aec98d8e5443a9072");
const fn hex<const N: usize>(text: &str) -> [u8; N] {
    const fn digit(c: u8) -> u8 {
        if c <= b'9' {
            c - b'0'
        } else {
            c - b'a' + 10
        }
    }
    let text = text.as_bytes();
    let mut out = [0u8; N];
    let mut i = 0;
    while i < N {
        out[i] = digit(text[2 * i]) * 16 + digit(text[2 * i + 1]);
        i += 1;
    }
    out
}

macro_rules! template {
    ($env:expr, $state:literal) => {
        Template {
            before_id: Bytes::from_slice(
                $env,
                include_bytes!(concat!("fixtures/", $state, "_before_id.txt")),
            ),
            after_id: Bytes::from_slice(
                $env,
                include_bytes!(concat!("fixtures/", $state, "_after_id.txt")),
            ),
        }
    };
}

pub fn rules(env: &Env) -> ProofRules {
    ProofRules {
        attestor: BytesN::from_array(env, &ATTESTOR),
        live: template!(env, "live"),
        gone: template!(env, "gone"),
    }
}

fn gone(env: &Env) -> Claim {
    let signature: [u8; 64] = hex(concat!(
        "08e31d7bbed6a61f6602a43052e8660a78218841df4598d507654aa5cf19e7ff",
        "28882261adc9c613c2fbb4107244788c00f5792f106865fcfae90e11853893a2"
    ));
    Claim {
        owner: Bytes::from_slice(env, b"0x2980245699ef21a153b9fdde71d8c1fca009b115"),
        context: Bytes::from_slice(env, include_bytes!("fixtures/gone_context.txt")),
        timestamp: GONE_AT,
        signature: BytesN::from_array(env, &signature),
        recovery_id: 1,
    }
}

fn live(env: &Env) -> Claim {
    let signature: [u8; 64] = hex(concat!(
        "f0178c1fd669876e4c035bda268d85eeb95ca717cbda5bb585c0b48d819a3aef",
        "0eeda10c16391e7d0d7774cdc54870cb0025090bf6d32362da4685c32301e17b"
    ));
    Claim {
        owner: Bytes::from_slice(env, b"0x1dd8bf0f7a5c4d0cf204f3a9cba4840cafa391b7"),
        context: Bytes::from_slice(env, include_bytes!("fixtures/live_context.txt")),
        timestamp: LIVE_AT,
        signature: BytesN::from_array(env, &signature),
        recovery_id: 1,
    }
}

/// A licence four days past its term when the claim was signed.
fn overdue(w: &World, platforms: u32, video: &str) -> u32 {
    w.env.ledger().set_timestamp(GONE_AT - 34 * DAY);
    let mut terms = w.terms();
    terms.platforms = platforms;
    let id = w.app.offer(&w.creator, &terms);
    w.app.fund(&id, &w.brand, &w.text(video));
    w.app.start(&id);
    w.env.ledger().set_timestamp(GONE_AT + 5);
    id
}

#[test]
fn a_real_signature_stops_the_meter_without_anyones_approval() {
    let w = world();
    let id = overdue(&w, PLATFORM_YOUTUBE, VIDEO);
    w.env.set_auths(&[]);
    w.app.submit_proof(&id, &VideoState::Gone, &gone(&w.env));
    assert_eq!(w.app.licence(&id).closed_at, Some(GONE_AT + 5));
}

#[test]
fn hiding_the_video_briefly_does_not_save_the_brand_anything() {
    let w = world();
    let id = overdue(&w, PLATFORM_YOUTUBE, VIDEO);
    w.app.submit_proof(&id, &VideoState::Gone, &gone(&w.env));
    let when_hidden = w.app.balance(&id).overtime;

    w.env.ledger().set_timestamp(LIVE_AT + 5);
    assert_eq!(w.app.balance(&id).overtime, when_hidden);
    w.app.submit_proof(&id, &VideoState::Live, &live(&w.env));
    assert_eq!(w.app.licence(&id).closed_at, None);

    let late = (LIVE_AT + 5 - w.app.licence(&id).ends_at) as i128;
    assert_eq!(w.app.balance(&id).overtime, 5 * USDC * late / DAY as i128);
}

#[test]
fn a_live_proof_cannot_pass_as_gone() {
    let w = world();
    let id = overdue(&w, PLATFORM_YOUTUBE, VIDEO);
    w.env.ledger().set_timestamp(LIVE_AT + 5);
    assert_eq!(
        w.app
            .try_submit_proof(&id, &VideoState::Gone, &live(&w.env)),
        Err(Ok(Error::InvalidProof))
    );
}

#[test]
fn a_proof_about_another_video_is_refused() {
    let w = world();
    let id = overdue(&w, PLATFORM_YOUTUBE, "jNQXAC9IVRw");
    assert_eq!(
        w.app
            .try_submit_proof(&id, &VideoState::Gone, &gone(&w.env)),
        Err(Ok(Error::InvalidProof))
    );
}

#[test]
fn any_edited_field_breaks_the_signature() {
    let w = world();
    let id = overdue(&w, PLATFORM_YOUTUBE, VIDEO);
    let real = gone(&w.env);
    let edited = [
        Claim {
            timestamp: GONE_AT + 1,
            ..real.clone()
        },
        Claim {
            context: Bytes::from_slice(&w.env, b"{}"),
            ..real.clone()
        },
        Claim {
            owner: Bytes::from_slice(&w.env, b"0x0000000000000000000000000000000000000000"),
            ..real.clone()
        },
        Claim {
            recovery_id: 0,
            ..real.clone()
        },
        Claim {
            recovery_id: 2,
            ..real
        },
    ];
    for claim in edited {
        let result = w.app.try_submit_proof(&id, &VideoState::Gone, &claim);
        assert_eq!(result, Err(Ok(Error::InvalidProof)));
    }
    assert_eq!(w.app.licence(&id).closed_at, None);
}

#[test]
fn an_old_proof_is_refused() {
    let w = world();
    let id = overdue(&w, PLATFORM_YOUTUBE, VIDEO);
    w.env.ledger().set_timestamp(GONE_AT + 601);
    assert_eq!(
        w.app
            .try_submit_proof(&id, &VideoState::Gone, &gone(&w.env)),
        Err(Ok(Error::StaleProof))
    );
}

#[test]
fn a_proof_from_before_the_meter_restarted_cannot_be_replayed() {
    let w = world();
    let id = overdue(&w, PLATFORM_YOUTUBE, VIDEO);
    w.app.submit_proof(&id, &VideoState::Gone, &gone(&w.env));
    w.app.contest(&id, &w.text("https://example.org/ad"));
    w.app.resolve(&id, &true, &0);
    assert_eq!(
        w.app
            .try_submit_proof(&id, &VideoState::Gone, &gone(&w.env)),
        Err(Ok(Error::StaleProof))
    );
}

#[test]
fn youtube_cannot_vouch_for_other_platforms() {
    let w = world();
    let id = overdue(&w, PLATFORM_YOUTUBE | PLATFORM_META, VIDEO);
    assert_eq!(
        w.app
            .try_submit_proof(&id, &VideoState::Gone, &gone(&w.env)),
        Err(Ok(Error::ProofNotApplicable))
    );
}
