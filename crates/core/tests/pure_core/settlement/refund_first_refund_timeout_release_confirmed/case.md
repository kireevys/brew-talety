# refund_first_refund_timeout_release_confirmed

После BrewFailed ожидаются возврат 13 и снятие резерва 7. Первый ответ (RefundFinished(NoAnswer)) сохраняется, его повтор отклоняется. Второй (ReleaseFinished(Confirmed)) завершает обработку в RequireMeatEngine с результатами обеих операций и одним вызовом человека. Его повтор отклоняется.
