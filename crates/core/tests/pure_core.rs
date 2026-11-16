use std::fs::{File, read_dir};
use std::path::PathBuf;

use brew_talety_core::core::{Event, OrderMachine};
use rstest::rstest;
use serde_json::json;

#[rstest]
fn story(#[files("tests/pure_core/**/state.json")] state_path: PathBuf) {
    let dir = state_path.parent().expect("story dir");
    let mut state: OrderMachine =
        serde_json::from_reader(File::open(&state_path).expect("open state")).expect("parse state");
    let mut paths: Vec<_> = read_dir(dir)
        .expect("read story dir")
        .map(|entry| entry.expect("read entry").path())
        .filter(|path| {
            path.extension().and_then(|ext| ext.to_str()) == Some("json")
                && path
                    .file_stem()
                    .and_then(|name| name.to_str())
                    .is_some_and(|name| name.starts_with(|c: char| c.is_ascii_digit()))
        })
        .collect();
    paths.sort();
    let mut steps = Vec::new();
    for path in paths {
        let step = path
            .file_stem()
            .expect("step name")
            .to_str()
            .expect("utf8 step");
        let event: Event =
            serde_json::from_reader(File::open(&path).expect("open event")).expect("parse event");
        let result = state.clone().transition(event);
        steps.push(json!({ "step": step, "result": &result }));
        if let Ok(decision) = result {
            state = decision.state;
        }
    }
    insta::with_settings!({ snapshot_path => dir, prepend_module_to_snapshot => false, omit_expression => true }, {
        insta::assert_json_snapshot!("result", json!({ "steps": steps, "final_state": state }));
    });
}
