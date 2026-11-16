# release_first_refund_timeout_release_timeout

После BrewFailed ожидаются возврат 13 и снятие резерва 7. Первый ответ (ReleaseFinished(NoAnswer)) сохраняется, его повтор отклоняется. Второй (RefundFinished(NoAnswer)) завершает обработку в RequireMeatEngine с результатами обеих операций и одним вызовом человека. Его повтор отклоняется.
