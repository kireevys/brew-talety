# negative/deadline_repeated — Порядок и повторы: deadline_repeated

## Бизнес-правило

Принимается только допустимое в текущем состоянии событие. Отвергнутые преждевременные события не запоминаются; повтор после достижения подходящего состояния допустим. Первый принятый исход определяет последующие решения; повтор не выдаёт компенсацию или расход резерва снова.

Источник ожиданий: [контракт README](../../../../../../README.md), `OrderMachine::transition`; ожидания заданы до генерации снапшота.

## Предусловия и данные

Денежные поля `price` и `amount` — точные десятичные строки в рублях; идентификаторы — десятичные строки в диапазоне u64.

Начальное состояние — `Uninitialized`; все промежуточные состояния получены событиями, не подставлены напрямую. Заказ `{"id":"42","recipe":"Espresso","price":"250"}`, reservation_id=`7`, payment_id=`13`. Полные данные каждого входа приведены ниже; для отвергнутого входа payload не заменяет сохранённые данные.

## Шаги и ожидания

| Шаг | Вход | Ожидаемый результат |
| --- | --- | --- |
| `01_start` | `{"Start":{"order":{"id":"42","recipe":"Espresso","price":"250"}}}` | `{"Reserving":{"order":{"id":"42","price":"250","recipe":"Espresso"}}}`; команды `[{"Reserve":{"recipe":"Espresso"}}]` |
| `02_reserved` | `{"Reserved":{"reservation_id":"7"}}` | `{"Reserved":{"order":{"id":"42","price":"250","recipe":"Espresso"},"reservation_id":"7"}}`; команды `[{"Charge":{"order_id":"42","amount":"250"}}]` |
| `03_paymentdeadlineexpired` | `{"Deadline":"Payment"}` | `{"PaymentTimedOut":{"order":{"id":"42","price":"250","recipe":"Espresso"},"reservation_id":"7"}}`; команды `[{"Release":{"reservation_id":"7"}}]` |
| `04_paymentdeadlineexpired` | `{"Deadline":"Payment"}` | отказ `UnexpectedEvent`; состояние `PaymentTimedOut` сохранено, команд нет |
| `05_paymentdeadlineexpired` | `{"Deadline":"Payment"}` | отказ `UnexpectedEvent`; состояние `PaymentTimedOut` сохранено, команд нет |
| `06_paid` | `{"Paid":{"payment_id":"13"}}` | `{"LatePayment":{"order":{"id":"42","price":"250","recipe":"Espresso"},"payment_id":"13","pending":"RefundAndRelease","reservation_id":"7"}}`; команды `[{"Refund":{"payment_id":"13"}}]` |
| `06_paid_ack_released` | `{"ReleaseFinished":"Confirmed"}` | `{"LatePayment":{"order":{"id":"42","price":"250","recipe":"Espresso"},"payment_id":"13","pending":{"Refund":{"release":"Confirmed"}},"reservation_id":"7"}}`; команды `[]` |
| `06_paid_result_refunded` | `{"RefundFinished":"Confirmed"}` | `{"Failed":{"order":{"id":"42","price":"250","recipe":"Espresso"},"reason":"PaymentTimedOut"}}`; команды `[]` |
| `07_paid` | `{"Paid":{"payment_id":"13"}}` | отказ `UnexpectedEvent`; состояние `FailedPaymentTimedOut` сохранено, команд нет |

## Итог

`{"Failed":{"order":{"id":"42","recipe":"Espresso","price":"250"},"reason":"PaymentTimedOut"}}`. Сверяется полный Result, порядок и payload команд и final_state. Отказ не выдаёт Decision и не изменяет переносимое runner состояние.
