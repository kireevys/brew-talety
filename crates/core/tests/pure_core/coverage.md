# Покрытие pure core

Runner проверяет полный результат каждого события, порядок команд и финальное
состояние по `result.snap`. В каталогах ниже сохранены истории от старта заказа
до результата, включая неверные события, повторы и граничные идентификаторы.

В [settlement](settlement/) собраны проверки завершения обязательных операций.

- По три исхода для снятия резерва после отказа оплаты и списания после приготовления.
- Девять сочетаний результатов возврата и снятия резерва, каждое в обоих порядках.
  Каждый сценарий повторяет ответ как во время ожидания второй операции, так и после завершения.
- Дедлайны резервирования и приготовления, поздняя оплата во время снятия резерва и после передачи человеку.
- Ответы склада на другую операцию.

## Каталог

- [brewing/brew_failed](brewing/brew_failed/case.md)
- [brewing/brewed](brewing/brewed/case.md)
- [brewing/distinct_brew_failed](brewing/distinct_brew_failed/case.md)
- [brewing/distinct_completed](brewing/distinct_completed/case.md)
- [brewing/max_brew_failed](brewing/max_brew_failed/case.md)
- [brewing/max_completed](brewing/max_completed/case.md)
- [brewing/one_brew_failed](brewing/one_brew_failed/case.md)
- [brewing/one_completed](brewing/one_completed/case.md)
- [brewing/zero_brew_failed](brewing/zero_brew_failed/case.md)
- [brewing/zero_completed](brewing/zero_completed/case.md)
- [negative/brewing_failure_first](negative/brewing_failure_first/case.md)
- [negative/brewing_success_first](negative/brewing_success_first/case.md)
- [negative/brewing_unexpected](negative/brewing_unexpected/case.md)
- [negative/completed_unexpected](negative/completed_unexpected/case.md)
- [negative/deadline_failure_first](negative/deadline_failure_first/case.md)
- [negative/deadline_repeated](negative/deadline_repeated/case.md)
- [negative/early_brew_failed_retried](negative/early_brew_failed_retried/case.md)
- [negative/early_brewed_retried](negative/early_brewed_retried/case.md)
- [negative/early_paid_retried](negative/early_paid_retried/case.md)
- [negative/early_reserved_retried](negative/early_reserved_retried/case.md)
- [negative/failed_brew_failed_unexpected](negative/failed_brew_failed_unexpected/case.md)
- [negative/failed_payment_failed_unexpected](negative/failed_payment_failed_unexpected/case.md)
- [negative/failed_payment_timed_out_unexpected](negative/failed_payment_timed_out_unexpected/case.md)
- [negative/failed_reservation_failed_unexpected](negative/failed_reservation_failed_unexpected/case.md)
- [negative/paid_repeated](negative/paid_repeated/case.md)
- [negative/payment_failure_first](negative/payment_failure_first/case.md)
- [negative/payment_success_first](negative/payment_success_first/case.md)
- [negative/payment_timed_out_unexpected](negative/payment_timed_out_unexpected/case.md)
- [negative/reservation_failure_first](negative/reservation_failure_first/case.md)
- [negative/reservation_success_first](negative/reservation_success_first/case.md)
- [negative/reserved_repeated](negative/reserved_repeated/case.md)
- [negative/reserving_unexpected](negative/reserving_unexpected/case.md)
- [negative/uninitialized_unexpected](negative/uninitialized_unexpected/case.md)
- [negative/waiting_payment_unexpected](negative/waiting_payment_unexpected/case.md)
- [order/repeated_start](order/repeated_start/case.md)
- [order/start](order/start/case.md)
- [payment/distinct_late_paid](payment/distinct_late_paid/case.md)
- [payment/distinct_payment_failed](payment/distinct_payment_failed/case.md)
- [payment/max_late_paid](payment/max_late_paid/case.md)
- [payment/max_payment_failed](payment/max_payment_failed/case.md)
- [payment/one_late_paid](payment/one_late_paid/case.md)
- [payment/one_payment_failed](payment/one_payment_failed/case.md)
- [payment/paid](payment/paid/case.md)
- [payment/payment_failed](payment/payment_failed/case.md)
- [payment/timeout_late_payment](payment/timeout_late_payment/case.md)
- [payment/zero_late_paid](payment/zero_late_paid/case.md)
- [payment/zero_payment_failed](payment/zero_payment_failed/case.md)
- [refund/brew_failed_refund_failed](refund/brew_failed_refund_failed/case.md)
- [refund/brew_failed_refunded](refund/brew_failed_refunded/case.md)
- [refund/payment_timed_out_refund_failed](refund/payment_timed_out_refund_failed/case.md)
- [refund/payment_timed_out_refunded](refund/payment_timed_out_refunded/case.md)
- [reservation/distinct_reservation_failed](reservation/distinct_reservation_failed/case.md)
- [reservation/max_reservation_failed](reservation/max_reservation_failed/case.md)
- [reservation/one_reservation_failed](reservation/one_reservation_failed/case.md)
- [reservation/reservation_failed](reservation/reservation_failed/case.md)
- [reservation/reserved](reservation/reserved/case.md)
- [reservation/zero_reservation_failed](reservation/zero_reservation_failed/case.md)

## Проверки

```sh
INSTA_UPDATE=no cargo test --workspace --locked
cargo check --workspace --locked
cargo +nightly fmt --all --check
cargo clippy --workspace --all-targets --all-features --locked -- -D warnings
```

Изменённые снапшоты требуют просмотра
и повторного запуска без acceptance. Clippy блокируется too_many_lines в transition:
195 строк при лимите 100 после nightly fmt. Порог не ослаблен, helpers не извлечены.
При заполненном основном диске использован существующий локальный Cargo cache
`target/scenario-cargo-home`; зависимости и toolchain проекта не менялись.
