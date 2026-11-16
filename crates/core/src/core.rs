use serde::{Deserialize, Serialize};

use crate::{Order, Recipe};

#[derive(Debug, Default, Clone, Serialize, Deserialize)]
pub enum OrderMachine {
    #[default]
    Uninitialized,
    Reserving {
        order: Order,
    },
    Reserved {
        order: Order,
        reservation_id: u64,
    },
    Brewing {
        order: Order,
        reservation_id: u64,
        payment_id: u64,
    },
    Completed {
        order: Order,
    },
    Brewed {
        order: Order,
        reservation_id: u64,
        payment_id: u64,
    },
    PaymentDeclined {
        order: Order,
        reservation_id: u64,
    },
    PaymentTimedOut {
        order: Order,
        reservation_id: u64,
    },
    BrewFailed {
        order: Order,
        payment_id: u64,
        reservation_id: u64,
        pending: Pending,
    },
    LatePayment {
        order: Order,
        payment_id: u64,
        reservation_id: u64,
        pending: Pending,
    },
    RequireMeatEngine {
        order: Order,
        issue: Intervention,
    },
    Failed {
        order: Order,
        reason: FailureReason,
    },
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum Outcome {
    Confirmed,
    Refused,
    NoAnswer,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum Pending {
    RefundAndRelease,
    Refund { release: Outcome },
    Release { refund: Outcome },
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum Intervention {
    ReservationNoAnswer,
    BrewingNoAnswer {
        reservation_id: u64,
        payment_id: u64,
    },
    Consume {
        reservation_id: u64,
        payment_id: u64,
        result: Outcome,
    },
    Release {
        reservation_id: u64,
        reason: FailureReason,
        result: Outcome,
    },
    RefundAndRelease {
        reservation_id: u64,
        payment_id: u64,
        reason: FailureReason,
        release: Outcome,
        refund: Outcome,
    },
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum FailureReason {
    ReservationFailed,
    PaymentFailed,
    BrewFailed,
    PaymentTimedOut,
}

#[derive(Debug, Serialize, Deserialize)]
pub enum Deadline {
    Reservation,
    Payment,
    Brewing,
}

#[derive(Debug, Deserialize)]
pub enum Event {
    Start { order: Order },
    Reserved { reservation_id: u64 },
    Deadline(Deadline),
    ReservationFailed,
    Paid { payment_id: u64 },
    PaymentFailed,
    Brewed,
    BrewFailed,
    ReleaseFinished(Outcome),
    ConsumeFinished(Outcome),
    RefundFinished(Outcome),
}

#[derive(Debug, Serialize, Deserialize)]
pub enum Command {
    CallMeatEngine {
        order_id: u64,
    },
    Reserve {
        recipe: Recipe,
    },
    Charge {
        order_id: u64,
        amount: bigdecimal::BigDecimal,
    },
    Brew {
        recipe: Recipe,
    },
    Consume {
        reservation_id: u64,
    },
    Refund {
        payment_id: u64,
    },
    Release {
        reservation_id: u64,
    },
}

#[derive(Debug, Serialize)]
pub struct Decision {
    pub state: OrderMachine,
    pub commands: Vec<Command>,
}

impl Decision {
    fn call_meat_engine(order: Order, issue: Intervention) -> Self {
        let order_id = order.id;
        Self {
            state: OrderMachine::RequireMeatEngine { order, issue },
            commands: vec![Command::CallMeatEngine { order_id }],
        }
    }
}

#[derive(Debug, Serialize)]
pub enum Rejection {
    AlreadyStarted,
    UnexpectedEvent,
}

impl OrderMachine {
    #[allow(clippy::too_many_lines)]
    pub fn transition(self, event: Event) -> Result<Decision, Rejection> {
        use OrderMachine::{
            BrewFailed, Brewed, Brewing, Completed, Failed, LatePayment, PaymentDeclined,
            PaymentTimedOut, RequireMeatEngine, Reserved, Reserving, Uninitialized,
        };
        use Outcome::{Confirmed, NoAnswer, Refused};

        let mut input = (self, event);
        let (state, commands) = match input {
            (Uninitialized, Event::Start { order }) => {
                let commands = vec![Command::Reserve {
                    recipe: order.recipe,
                }];
                (Reserving { order }, commands)
            }
            (Reserving { order }, Event::Reserved { reservation_id }) => {
                let commands = vec![Command::Charge {
                    order_id: order.id,
                    amount: order.price.clone(),
                }];
                (
                    Reserved {
                        order,
                        reservation_id,
                    },
                    commands,
                )
            }
            (Reserving { order }, Event::ReservationFailed) => (
                Failed {
                    order,
                    reason: FailureReason::ReservationFailed,
                },
                vec![],
            ),
            (Reserving { order }, Event::Deadline(Deadline::Reservation)) => {
                return Ok(Decision::call_meat_engine(
                    order,
                    Intervention::ReservationNoAnswer,
                ));
            }
            (
                Reserved {
                    order,
                    reservation_id,
                },
                Event::Paid { payment_id },
            ) => {
                let commands = vec![Command::Brew {
                    recipe: order.recipe,
                }];
                (
                    Brewing {
                        order,
                        reservation_id,
                        payment_id,
                    },
                    commands,
                )
            }
            (
                Reserved {
                    order,
                    reservation_id,
                },
                Event::PaymentFailed,
            ) => (
                PaymentDeclined {
                    order,
                    reservation_id,
                },
                vec![Command::Release { reservation_id }],
            ),
            (
                Reserved {
                    order,
                    reservation_id,
                },
                Event::Deadline(Deadline::Payment),
            ) => (
                PaymentTimedOut {
                    order,
                    reservation_id,
                },
                vec![Command::Release { reservation_id }],
            ),
            (
                Brewing {
                    order,
                    reservation_id,
                    payment_id,
                },
                Event::Brewed,
            ) => (
                Brewed {
                    order,
                    reservation_id,
                    payment_id,
                },
                vec![Command::Consume { reservation_id }],
            ),
            (
                Brewing {
                    order,
                    reservation_id,
                    payment_id,
                },
                Event::BrewFailed,
            ) => (
                BrewFailed {
                    order,
                    payment_id,
                    reservation_id,
                    pending: Pending::RefundAndRelease,
                },
                vec![
                    Command::Refund { payment_id },
                    Command::Release { reservation_id },
                ],
            ),
            (
                Brewing {
                    order,
                    reservation_id,
                    payment_id,
                },
                Event::Deadline(Deadline::Brewing),
            ) => {
                return Ok(Decision::call_meat_engine(
                    order,
                    Intervention::BrewingNoAnswer {
                        reservation_id,
                        payment_id,
                    },
                ));
            }
            (Brewed { order, .. }, Event::ConsumeFinished(Confirmed)) => {
                (Completed { order }, vec![])
            }
            (
                Brewed {
                    order,
                    reservation_id,
                    payment_id,
                },
                Event::ConsumeFinished(result @ (Refused | NoAnswer)),
            ) => {
                return Ok(Decision::call_meat_engine(
                    order,
                    Intervention::Consume {
                        reservation_id,
                        payment_id,
                        result,
                    },
                ));
            }
            (PaymentDeclined { order, .. }, Event::ReleaseFinished(Confirmed)) => (
                Failed {
                    order,
                    reason: FailureReason::PaymentFailed,
                },
                vec![],
            ),
            (
                PaymentDeclined {
                    order,
                    reservation_id,
                },
                Event::ReleaseFinished(result @ (Refused | NoAnswer)),
            ) => {
                return Ok(Decision::call_meat_engine(
                    order,
                    Intervention::Release {
                        reservation_id,
                        reason: FailureReason::PaymentFailed,
                        result,
                    },
                ));
            }
            (
                PaymentTimedOut {
                    order,
                    reservation_id,
                },
                Event::Paid { payment_id },
            ) => (
                LatePayment {
                    order,
                    payment_id,
                    reservation_id,
                    pending: Pending::RefundAndRelease,
                },
                vec![Command::Refund { payment_id }],
            ),
            (
                PaymentTimedOut {
                    order,
                    reservation_id,
                },
                Event::ReleaseFinished(result),
            ) => {
                return Ok(Decision::call_meat_engine(
                    order,
                    Intervention::Release {
                        reservation_id,
                        reason: FailureReason::PaymentTimedOut,
                        result,
                    },
                ));
            }
            (
                BrewFailed {
                    pending: ref mut pending @ Pending::RefundAndRelease,
                    ..
                }
                | LatePayment {
                    pending: ref mut pending @ Pending::RefundAndRelease,
                    ..
                },
                Event::RefundFinished(refund),
            ) => {
                *pending = Pending::Release { refund };
                (input.0, vec![])
            }
            (
                BrewFailed {
                    pending: ref mut pending @ Pending::RefundAndRelease,
                    ..
                }
                | LatePayment {
                    pending: ref mut pending @ Pending::RefundAndRelease,
                    ..
                },
                Event::ReleaseFinished(release),
            ) => {
                *pending = Pending::Refund { release };
                (input.0, vec![])
            }
            (
                BrewFailed {
                    order,
                    payment_id,
                    reservation_id,
                    pending: Pending::Refund { release },
                },
                Event::RefundFinished(refund),
            )
            | (
                BrewFailed {
                    order,
                    payment_id,
                    reservation_id,
                    pending: Pending::Release { refund },
                },
                Event::ReleaseFinished(release),
            ) => {
                let reason = FailureReason::BrewFailed;
                match (refund, release) {
                    (Confirmed, Confirmed) => (Failed { order, reason }, vec![]),
                    (Confirmed, Refused | NoAnswer)
                    | (Refused | NoAnswer, Confirmed | Refused | NoAnswer) => {
                        return Ok(Decision::call_meat_engine(
                            order,
                            Intervention::RefundAndRelease {
                                reservation_id,
                                payment_id,
                                reason,
                                release,
                                refund,
                            },
                        ));
                    }
                }
            }
            (
                LatePayment {
                    order,
                    payment_id,
                    reservation_id,
                    pending: Pending::Refund { release },
                },
                Event::RefundFinished(refund),
            )
            | (
                LatePayment {
                    order,
                    payment_id,
                    reservation_id,
                    pending: Pending::Release { refund },
                },
                Event::ReleaseFinished(release),
            ) => {
                let reason = FailureReason::PaymentTimedOut;
                match (refund, release) {
                    (Confirmed, Confirmed) => (Failed { order, reason }, vec![]),
                    (Confirmed, Refused | NoAnswer)
                    | (Refused | NoAnswer, Confirmed | Refused | NoAnswer) => {
                        return Ok(Decision::call_meat_engine(
                            order,
                            Intervention::RefundAndRelease {
                                reservation_id,
                                payment_id,
                                reason,
                                release,
                                refund,
                            },
                        ));
                    }
                }
            }
            (
                Reserving { .. }
                | Reserved { .. }
                | Brewing { .. }
                | Brewed { .. }
                | PaymentDeclined { .. }
                | PaymentTimedOut { .. }
                | BrewFailed { .. }
                | LatePayment { .. }
                | Completed { .. }
                | Failed { .. }
                | RequireMeatEngine { .. },
                Event::Start { .. },
            ) => return Err(Rejection::AlreadyStarted),
            (
                Uninitialized
                | Reserving { .. }
                | Reserved { .. }
                | Brewing { .. }
                | Brewed { .. }
                | PaymentDeclined { .. }
                | PaymentTimedOut { .. }
                | BrewFailed { .. }
                | LatePayment { .. }
                | Completed { .. }
                | Failed { .. }
                | RequireMeatEngine { .. },
                Event::Reserved { .. }
                | Event::ReservationFailed
                | Event::Paid { .. }
                | Event::PaymentFailed
                | Event::Brewed
                | Event::BrewFailed
                | Event::ReleaseFinished(_)
                | Event::ConsumeFinished(_)
                | Event::RefundFinished(_)
                | Event::Deadline(Deadline::Reservation | Deadline::Payment | Deadline::Brewing),
            ) => return Err(Rejection::UnexpectedEvent),
        };
        Ok(Decision { state, commands })
    }
}
