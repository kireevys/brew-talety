# reservation/distinct_reservation_failed — Передача данных distinct: reservation_failed

## Бизнес-правило

Идентификаторы u64 и денежные значения в рублях переносятся без арифметики и без валидации диапазона бизнес-значений. Charge использует id и price заказа; Consume/Release — id принятого резерва; Refund — id принятой оплаты; рецепт Espresso сохраняется. Проверка не утверждает бизнес-допустимость нулевой цены или идентификатора.

Источник ожиданий: [контракт README](../../../../../../README.md), `OrderMachine::transition`; ожидания заданы до генерации снапшота.

## Предусловия и данные

Денежные поля `price` и `amount` — точные десятичные строки в рублях; идентификаторы — u64.

Начальное состояние — `Uninitialized`; все промежуточные состояния получены событиями, не подставлены напрямую. Заказ `{"id":18446744073709551615,"recipe":"Espresso","price":"0.01"}`, reservation_id=`0`, payment_id=`18446744073709551614`. Полные данные каждого входа приведены ниже; для отвергнутого входа payload не заменяет сохранённые данные.

## Шаги и ожидания

| Шаг | Вход | Ожидаемый результат |
| --- | --- | --- |
| `01_start` | `{"Start":{"order":{"id":18446744073709551615,"recipe":"Espresso","price":"0.01"}}}` | `{"Reserving":{"order":{"id":18446744073709551615,"price":"0.01","recipe":"Espresso"}}}`; команды `[{"Reserve":{"recipe":"Espresso"}}]` |
| `02_reservationfailed` | `"ReservationFailed"` | `{"Failed":{"order":{"id":18446744073709551615,"recipe":"Espresso","price":"0.01"},"reason":"ReservationFailed"}}`; команды `[]` |

## Итог

`{"Failed":{"order":{"id":18446744073709551615,"recipe":"Espresso","price":"0.01"},"reason":"ReservationFailed"}}`. Сверяется полный Result, порядок и payload команд и final_state. Отказ не выдаёт Decision и не изменяет переносимое runner состояние.
