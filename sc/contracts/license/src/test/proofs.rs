//! Uses a claim that Reclaim's public attestor really signed on 2026-12-27,
//! after the YouTube Data API answered that the video below is not available.

use soroban_sdk::{Bytes, BytesN};

use super::*;

const VIDEO: &str = "fMW37wi1F74";
const SIGNED_AT: u64 = 1_798_389_752;
const OWNER: &[u8] = b"0x2980245699ef21a153b9fdde71d8c1fca009b115";
const ATTESTOR: [u8; 20] = hex("244897572368eadf65bfbc5aec98d8e5443a9072");
const SIGNATURE: [u8; 64] = hex(concat!(
    "08e31d7bbed6a61f6602a43052e8660a78218841df4598d507654aa5cf19e7ff",
    "28882261adc9c613c2fbb4107244788c00f5792f106865fcfae90e11853893a2"
));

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

pub fn rules(env: &Env) -> ProofRules {
    let template = Template {
        before_id: Bytes::from_slice(env, include_bytes!("fixtures/before_id.txt")),
        after_id: Bytes::from_slice(env, include_bytes!("fixtures/after_id.txt")),
    };
    ProofRules {
        attestor: BytesN::from_array(env, &ATTESTOR),
        live: template.clone(),
        gone: template,
    }
}

fn claim(env: &Env) -> Claim {
    Claim {
        owner: Bytes::from_slice(env, OWNER),
        context: Bytes::from_slice(env, include_bytes!("fixtures/context.txt")),
        timestamp: SIGNED_AT,
        signature: BytesN::from_array(env, &SIGNATURE),
        recovery_id: 1,
    }
}

/// A licence four days past its term when the claim was signed.
fn overdue(w: &World, platforms: u32, video: &str) -> u32 {
    w.env.ledger().set_timestamp(SIGNED_AT - 34 * DAY);
    let mut terms = w.terms();
    terms.platforms = platforms;
    let id = w.app.offer(&w.creator, &terms);
    w.app.fund(&id, &w.brand, &w.text(video));
    w.app.start(&id);
    w.env.ledger().set_timestamp(SIGNED_AT + 5);
    id
}

#[test]
fn a_real_signature_stops_the_meter_without_anyones_approval() {
    let w = world();
    let id = overdue(&w, PLATFORM_YOUTUBE, VIDEO);
    w.env.set_auths(&[]);
    w.app.submit_proof(&id, &VideoState::Gone, &claim(&w.env));
    assert_eq!(w.app.licence(&id).closed_at, Some(SIGNED_AT + 5));
}

#[test]
fn a_real_signature_restarts_the_meter() {
    let w = world();
    let id = overdue(&w, PLATFORM_YOUTUBE, VIDEO);
    w.env.ledger().set_timestamp(SIGNED_AT - DAY);
    w.app.report_down(&id);
    assert_eq!(w.app.balance(&id).overtime, 15 * USDC);
    w.env.ledger().set_timestamp(SIGNED_AT);
    w.app.submit_proof(&id, &VideoState::Live, &claim(&w.env));
    assert_eq!(w.app.licence(&id).closed_at, None);
    assert_eq!(w.app.balance(&id).overtime, 20 * USDC);
}

#[test]
fn a_proof_about_another_video_is_refused() {
    let w = world();
    let id = overdue(&w, PLATFORM_YOUTUBE, "jNQXAC9IVRw");
    assert_eq!(
        w.app
            .try_submit_proof(&id, &VideoState::Gone, &claim(&w.env)),
        Err(Ok(Error::InvalidProof))
    );
}

#[test]
fn any_edited_field_breaks_the_signature() {
    let w = world();
    let id = overdue(&w, PLATFORM_YOUTUBE, VIDEO);
    let real = claim(&w.env);
    let edited = [
        Claim {
            timestamp: SIGNED_AT + 1,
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
    w.env.ledger().set_timestamp(SIGNED_AT + 601);
    assert_eq!(
        w.app
            .try_submit_proof(&id, &VideoState::Gone, &claim(&w.env)),
        Err(Ok(Error::StaleProof))
    );
}

#[test]
fn a_proof_from_before_the_meter_restarted_cannot_be_replayed() {
    let w = world();
    let id = overdue(&w, PLATFORM_YOUTUBE, VIDEO);
    w.app.submit_proof(&id, &VideoState::Gone, &claim(&w.env));
    w.app.contest(&id, &w.text("https://example.org/ad"));
    w.app.resolve(&id, &true, &0);
    assert_eq!(
        w.app
            .try_submit_proof(&id, &VideoState::Gone, &claim(&w.env)),
        Err(Ok(Error::StaleProof))
    );
}

#[test]
fn youtube_cannot_vouch_for_other_platforms() {
    let w = world();
    let id = overdue(&w, PLATFORM_YOUTUBE | PLATFORM_META, VIDEO);
    assert_eq!(
        w.app
            .try_submit_proof(&id, &VideoState::Gone, &claim(&w.env)),
        Err(Ok(Error::ProofNotApplicable))
    );
}
