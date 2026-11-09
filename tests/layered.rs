use brew_talety::*;
use mockall::{Sequence, mock, predicate::eq};
use std::future::{Future, pending, ready};

mock! {
    Stock {}
    impl Stock for Stock {
        fn try_reserve(&self, recipe: &Recipe) -> impl Future<Output = Result<Reservation, IoError>> + Send;
        fn release(&self, reservation: Reservation) -> impl Future<Output = Result<(), IoError>> + Send;
        fn consume(&self, reservation: Reservation) -> impl Future<Output = Result<(), IoError>> + Send;
    }
}

mock! {
    Payments {}
    impl Payments for Payments {
        fn charge(&self, order_id: u64, amount: u64) -> impl Future<Output = Result<Payment, IoError>> + Send;
        fn refund(&self, payment: Payment) -> impl Future<Output = Result<(), IoError>> + Send;
    }
}

mock! {
    Machine {}
    impl Machine for Machine {
        fn brew(&self, recipe: &Recipe) -> impl Future<Output = Result<Coffee, MachineError>> + Send;
    }
}

#[tokio::test(start_paused = true)]
async fn releases_reservation_after_thirty_seconds() {
    let mut sequence = Sequence::new();
    let mut stock = MockStock::new();
    let mut payments = MockPayments::new();
    let mut machine = MockMachine::new();
    stock
        .expect_try_reserve()
        .with(eq(Recipe::Espresso))
        .times(1)
        .in_sequence(&mut sequence)
        .returning(|_| Box::pin(ready(Ok(Reservation(7)))));
    payments
        .expect_charge()
        .with(eq(42), eq(25000))
        .times(1)
        .in_sequence(&mut sequence)
        .returning(|_, _| Box::pin(pending()));
    stock
        .expect_release()
        .with(eq(Reservation(7)))
        .times(1)
        .in_sequence(&mut sequence)
        .returning(|_| Box::pin(ready(Ok(()))));
    machine.expect_brew().never();
    payments.expect_refund().never();
    stock.expect_consume().never();
    let service = CoffeeService {
        stock,
        payments,
        machine,
    };
    let started = tokio::time::Instant::now();
    let result = tokio::time::timeout(
        std::time::Duration::from_secs(31),
        service.make_coffee(order()),
    )
    .await;
    assert_eq!(result, Ok(Err(CoffeeError::PaymentTimedOut)));
    assert_eq!(started.elapsed(), std::time::Duration::from_secs(30));
}

#[tokio::test]
async fn refunds_and_releases_when_brewing_fails() {
    let mut sequence = Sequence::new();
    let mut stock = MockStock::new();
    let mut payments = MockPayments::new();
    let mut machine = MockMachine::new();
    stock
        .expect_try_reserve()
        .with(eq(Recipe::Espresso))
        .times(1)
        .in_sequence(&mut sequence)
        .returning(|_| Box::pin(ready(Ok(Reservation(7)))));
    payments
        .expect_charge()
        .with(eq(42), eq(25000))
        .times(1)
        .in_sequence(&mut sequence)
        .returning(|_, _| Box::pin(ready(Ok(Payment(9)))));
    machine
        .expect_brew()
        .with(eq(Recipe::Espresso))
        .times(1)
        .in_sequence(&mut sequence)
        .returning(|_| Box::pin(ready(Err(MachineError::BrewFailed))));
    payments
        .expect_refund()
        .with(eq(Payment(9)))
        .times(1)
        .in_sequence(&mut sequence)
        .returning(|_| Box::pin(ready(Ok(()))));
    stock
        .expect_release()
        .with(eq(Reservation(7)))
        .times(1)
        .in_sequence(&mut sequence)
        .returning(|_| Box::pin(ready(Ok(()))));
    stock.expect_consume().never();
    let service = CoffeeService {
        stock,
        payments,
        machine,
    };
    assert_eq!(
        service.make_coffee(order()).await,
        Err(CoffeeError::Brew(MachineError::BrewFailed))
    );
}

fn order() -> Order {
    Order {
        id: 42,
        recipe: Recipe::Espresso,
        price: 25000,
    }
}

#[tokio::test]
async fn sells_coffee() {
    let mut sequence = Sequence::new();
    let mut stock = MockStock::new();
    let mut payments = MockPayments::new();
    let mut machine = MockMachine::new();
    stock
        .expect_try_reserve()
        .with(eq(Recipe::Espresso))
        .times(1)
        .in_sequence(&mut sequence)
        .returning(|_| Box::pin(ready(Ok(Reservation(7)))));
    payments
        .expect_charge()
        .with(eq(42), eq(25000))
        .times(1)
        .in_sequence(&mut sequence)
        .returning(|_, _| Box::pin(ready(Ok(Payment(9)))));
    machine
        .expect_brew()
        .with(eq(Recipe::Espresso))
        .times(1)
        .in_sequence(&mut sequence)
        .returning(|_| Box::pin(ready(Ok(Coffee))));
    stock
        .expect_consume()
        .with(eq(Reservation(7)))
        .times(1)
        .in_sequence(&mut sequence)
        .returning(|_| Box::pin(ready(Ok(()))));
    stock.expect_release().never();
    payments.expect_refund().never();
    let service = CoffeeService {
        stock,
        payments,
        machine,
    };
    assert_eq!(service.make_coffee(order()).await, Ok(Coffee));
}

#[tokio::test]
async fn releases_reservation_when_payment_is_declined() {
    let mut sequence = Sequence::new();
    let mut stock = MockStock::new();
    let mut payments = MockPayments::new();
    let mut machine = MockMachine::new();
    stock
        .expect_try_reserve()
        .with(eq(Recipe::Espresso))
        .times(1)
        .in_sequence(&mut sequence)
        .returning(|_| Box::pin(ready(Ok(Reservation(7)))));
    payments
        .expect_charge()
        .with(eq(42), eq(25000))
        .times(1)
        .in_sequence(&mut sequence)
        .returning(|_, _| Box::pin(ready(Err(IoError::Rejected))));
    stock
        .expect_release()
        .with(eq(Reservation(7)))
        .times(1)
        .in_sequence(&mut sequence)
        .returning(|_| Box::pin(ready(Ok(()))));
    machine.expect_brew().never();
    payments.expect_refund().never();
    stock.expect_consume().never();
    let service = CoffeeService {
        stock,
        payments,
        machine,
    };
    assert_eq!(
        service.make_coffee(order()).await,
        Err(CoffeeError::Payment(IoError::Rejected))
    );
}
