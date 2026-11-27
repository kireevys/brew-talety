# payment/max_late_paid — Передача данных max: late_paid

## Бизнес-правило

Идентификаторы u64 и денежные значения в рублях переносятся без арифметики и без валидации диапазона бизнес-значений. Charge использует id и price заказа; Consume/Release — id принятого резерва; Refund — id принятой оплаты; рецепт Espresso сохраняется. Проверка не утверждает бизнес-допустимость нулевой цены или идентификатора.

Источник ожиданий: [контракт README](../../../../../../README.md), `OrderMachine::transition`; ожидания заданы до генерации снапшота.

## Предусловия и данные

Денежные поля `price` и `amount` — точные десятичные строки в рублях; идентификаторы — десятичные строки в диапазоне u64.

Начальное состояние — `Uninitialized`; все промежуточные состояния получены событиями, не подставлены напрямую. Заказ `{"id":"18446744073709551615","recipe":"Espresso","price":"184467440737095516.15"}`, reservation_id=`18446744073709551615`, payment_id=`18446744073709551615`. Полные данные каждого входа приведены ниже; для отвергнутого входа payload не заменяет сохранённые данные.

## Шаги и ожидания

| Шаг | Вход | Ожидаемый результат |
| --- | --- | --- |
| `01_start` | `{"Start":{"order":{"id":"18446744073709551615","recipe":"Espresso","price":"184467440737095516.15"}}}` | `{"Reserving":{"order":{"id":"18446744073709551615","price":"184467440737095516.15","recipe":"Espresso"}}}`; команды `[{"Reserve":{"recipe":"Espresso"}}]` |
| `02_reserved` | `{"Reserved":{"reservation_id":"18446744073709551615"}}` | `{"Reserved":{"order":{"id":"18446744073709551615","price":"184467440737095516.15","recipe":"Espresso"},"reservation_id":"18446744073709551615"}}`; команды `[{"Charge":{"order_id":"18446744073709551615","amount":"184467440737095516.15"}}]` |
| `03_paymentdeadlineexpired` | `{"Deadline":"Payment"}` | `{"PaymentTimedOut":{"order":{"id":"18446744073709551615","price":"184467440737095516.15","recipe":"Espresso"},"reservation_id":"18446744073709551615"}}`; команды `[{"Release":{"reservation_id":"18446744073709551615"}}]` |
| `04_paid` | `{"Paid":{"payment_id":"18446744073709551615"}}` | `{"LatePayment":{"order":{"id":"18446744073709551615","price":"184467440737095516.15","recipe":"Espresso"},"payment_id":"18446744073709551615","pending":"RefundAndRelease","reservation_id":"18446744073709551615"}}`; команды `[{"Refund":{"payment_id":"18446744073709551615"}}]` |
| `04_paid_ack_released` | `{"ReleaseFinished":"Confirmed"}` | `{"LatePayment":{"order":{"id":"18446744073709551615","price":"184467440737095516.15","recipe":"Espresso"},"payment_id":"18446744073709551615","pending":{"Refund":{"release":"Confirmed"}},"reservation_id":"18446744073709551615"}}`; команды `[]` |
| `04_paid_result_refunded` | `{"RefundFinished":"Confirmed"}` | `{"Failed":{"order":{"id":"18446744073709551615","price":"184467440737095516.15","recipe":"Espresso"},"reason":"PaymentTimedOut"}}`; команды `[]` |

## Итог

`{"Failed":{"order":{"id":"18446744073709551615","recipe":"Espresso","price":"184467440737095516.15"},"reason":"PaymentTimedOut"}}`. Сверяется полный Result, порядок и payload команд и final_state. Отказ не выдаёт Decision и не изменяет переносимое runner состояние.
