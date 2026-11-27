//! Mechanical JSON transport around the real domain transition. No service IO.
use std::cell::RefCell;

use brew_talety_core::core::{Decision, Event, OrderMachine, Rejection};
use serde::{Deserialize, Serialize};
use serde_json::json;

thread_local! { static OUTPUT: RefCell<Vec<u8>> = const { RefCell::new(Vec::new()) }; }

#[derive(Deserialize)]
struct Request {
    state: OrderMachine,
    event: Event,
}

#[derive(Serialize)]
struct Response<'a> {
    result: &'a Result<Decision, Rejection>,
    state: &'a OrderMachine,
}

fn evaluate(input: &[u8]) -> serde_json::Result<Vec<u8>> {
    let Request { state, event } = serde_json::from_slice(input)?;
    let result = state.clone().transition(event);
    let next = result.as_ref().map_or(&state, |decision| &decision.state);
    serde_json::to_vec(&Response {
        result: &result,
        state: next,
    })
}

/// Allocate an exact-length input buffer owned by the caller until dealloc.
#[must_use]
#[unsafe(no_mangle)]
pub extern "C" fn alloc(len: usize) -> *mut u8 {
    Box::into_raw(vec![0_u8; len].into_boxed_slice()).cast::<u8>()
}

/// # Safety
/// ptr and len must describe an allocation returned by alloc, exactly once.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn dealloc(ptr: *mut u8, len: usize) {
    // SAFETY: the ABI caller retains the original pointer and allocation length.
    unsafe {
        drop(Box::from_raw(std::ptr::slice_from_raw_parts_mut(ptr, len)));
    }
}

/// # Safety
/// ptr and len must refer to a live initialized input allocation. Output stays
/// valid until the next run; JS copies it synchronously before another call.
#[must_use]
#[unsafe(no_mangle)]
pub unsafe extern "C" fn run(ptr: *const u8, len: usize) -> *const u8 {
    // SAFETY: the ABI caller supplies its initialized input buffer.
    let input = unsafe { std::slice::from_raw_parts(ptr, len) };
    let response = evaluate(input).unwrap_or_else(|error| {
        json!({ "error": error.to_string() })
            .to_string()
            .into_bytes()
    });
    OUTPUT.with(|output| {
        let mut output = output.borrow_mut();
        *output = response;
        output.as_ptr()
    })
}

/// Length of the output buffer retained until the next call to run.
#[must_use]
#[unsafe(no_mangle)]
pub extern "C" fn result_len() -> usize {
    OUTPUT.with(|output| output.borrow().len())
}
