use brew_talety::{
    Coffee, CoffeeError, CoffeeService, IoError, Machine, MachineError, Order, Payment, Payments,
    Recipe, Reservation, Stock,
};
use clap::{Parser, ValueEnum};

#[derive(Debug, Parser)]
#[command(version, about = "Демонстрация приготовления кофе")]
struct Cli {
    #[arg(value_enum, default_value_t = Scenario::Success)]
    scenario: Scenario,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, ValueEnum)]
enum Scenario {
    Success,
    BrewFailed,
}

// Демонстрационные адаптеры: печатают операции, не обращаясь к внешним системам.
struct DemoStock;
struct DemoPayments;
struct DemoMachine {
    fail_brewing: bool,
}

impl Stock for DemoStock {
    async fn try_reserve(&self, recipe: &Recipe) -> Result<Reservation, IoError> {
        println!("Склад: резервируем ингредиенты для {recipe:?}, резерв 7");
        Ok(Reservation(7))
    }

    async fn release(&self, reservation: Reservation) -> Result<(), IoError> {
        println!("Склад: освобождаем резерв {}", reservation.0);
        Ok(())
    }

    async fn consume(&self, reservation: Reservation) -> Result<(), IoError> {
        println!("Склад: списываем ингредиенты из резерва {}", reservation.0);
        Ok(())
    }
}

impl Payments for DemoPayments {
    async fn charge(&self, order_id: u64, amount: u64) -> Result<Payment, IoError> {
        println!("Оплата: заказ {order_id}, списываем {amount} копеек, платёж 9");
        Ok(Payment(9))
    }

    async fn refund(&self, payment: Payment) -> Result<(), IoError> {
        println!("Оплата: возвращаем деньги по платежу {}", payment.0);
        Ok(())
    }
}

impl Machine for DemoMachine {
    async fn brew(&self, recipe: &Recipe) -> Result<Coffee, MachineError> {
        println!("Кофемашина: готовим {recipe:?}");
        if self.fail_brewing {
            println!("Кофемашина: приготовление завершилось ошибкой");
            return Err(MachineError::BrewFailed);
        }
        println!("Кофемашина: кофе готов");
        Ok(Coffee)
    }
}

#[tokio::main(flavor = "current_thread")]
async fn main() {
    let cli = Cli::parse();
    let fail_brewing = cli.scenario == Scenario::BrewFailed;

    println!("Демо: все внешние операции имитируются, реальные деньги не списываются.");
    let service = CoffeeService {
        stock: DemoStock,
        payments: DemoPayments,
        machine: DemoMachine { fail_brewing },
    };
    let order = Order {
        id: 42,
        recipe: Recipe::Espresso,
        price: 25000,
    };

    match service.make_coffee(order).await {
        Ok(_) => println!("Результат: заказ выполнен"),
        Err(CoffeeError::Brew(MachineError::BrewFailed)) => {
            println!("Результат: ошибка приготовления; возврат и освобождение резерва выполнены");
        }
        Err(error) => {
            eprintln!("Результат: {error:?}");
            std::process::exit(1);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use clap::error::ErrorKind;

    #[test]
    fn defaults_to_success() {
        let cli = Cli::try_parse_from(["brew-talety"]).unwrap();
        assert_eq!(cli.scenario, Scenario::Success);
    }

    #[test]
    fn accepts_brew_failed() {
        let cli = Cli::try_parse_from(["brew-talety", "brew-failed"]).unwrap();
        assert_eq!(cli.scenario, Scenario::BrewFailed);
    }

    #[test]
    fn displays_help() {
        let error = Cli::try_parse_from(["brew-talety", "--help"]).unwrap_err();
        assert_eq!(error.kind(), ErrorKind::DisplayHelp);
        assert!(error.to_string().contains("brew-failed"));
    }

    #[test]
    fn displays_version() {
        let error = Cli::try_parse_from(["brew-talety", "--version"]).unwrap_err();
        assert_eq!(error.kind(), ErrorKind::DisplayVersion);
        assert!(error.to_string().contains(env!("CARGO_PKG_VERSION")));
    }

    #[test]
    fn rejects_unknown_scenario() {
        let error = Cli::try_parse_from(["brew-talety", "unknown"]).unwrap_err();
        assert_eq!(error.kind(), ErrorKind::InvalidValue);
    }

    #[test]
    fn rejects_extra_argument() {
        let error = Cli::try_parse_from(["brew-talety", "brew-failed", "extra"]).unwrap_err();
        assert_eq!(error.kind(), ErrorKind::UnknownArgument);
    }
}
