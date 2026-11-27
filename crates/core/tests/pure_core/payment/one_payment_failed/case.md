# payment/one_payment_failed — Передача данных one: payment_failed

## Бизнес-правило

Идентификаторы u64 и денежные значения в рублях переносятся без арифметики и без валидации диапазона бизнес-значений. Charge использует id и price заказа; Consume/Release — id принятого резерва; Refund — id принятой оплаты; рецепт Espresso сохраняется. Проверка не утверждает бизнес-допустимость нулевой цены или идентификатора.

Источник ожиданий: [контракт README](../../../../../../README.md), `OrderMachine::transition`; ожидания заданы до генерации снапшота.

## Предусловия и данные

Денежные поля `price` и `amount` — точные десятичные строки в рублях; идентификаторы — десятичные строки в диапазоне u64.

Начальное состояние — `Uninitialized`; все промежуточные состояния получены событиями, не подставлены напрямую. Заказ `{"id":"1","recipe":"Espresso","price":"0.01"}`, reservation_id=`1`, payment_id=`1`. Полные данные каждого входа приведены ниже; для отвергнутого входа payload не заменяет сохранённые данные.

## Шаги и ожидания

| Шаг | Вход | Ожидаемый результат |
| --- | --- | --- |
| `01_start` | `{"Start":{"order":{"id":"1","recipe":"Espresso","price":"0.01"}}}` | `{"Reserving":{"order":{"id":"1","price":"0.01","recipe":"Espresso"}}}`; команды `[{"Reserve":{"recipe":"Espresso"}}]` |
| `02_reserved` | `{"Reserved":{"reservation_id":"1"}}` | `{"Reserved":{"order":{"id":"1","price":"0.01","recipe":"Espresso"},"reservation_id":"1"}}`; команды `[{"Charge":{"order_id":"1","amount":"0.01"}}]` |
| `03_paymentfailed` | `"PaymentFailed"` | `{"PaymentDeclined":{"order":{"id":"1","price":"0.01","recipe":"Espresso"},"reservation_id":"1"}}`; команды `[{"Release":{"reservation_id":"1"}}]` |
| `03_paymentfailed_ack_released` | `{"ReleaseFinished":"Confirmed"}` | `{"Failed":{"order":{"id":"1","price":"0.01","recipe":"Espresso"},"reason":"PaymentFailed"}}`; команды `[]` |

## Итог

`{"Failed":{"order":{"id":"1","recipe":"Espresso","price":"0.01"},"reason":"PaymentFailed"}}`. Сверяется полный Result, порядок и payload команд и final_state. Отказ не выдаёт Decision и не изменяет переносимое runner состояние.
