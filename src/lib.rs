#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Recipe {
    Espresso,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Order {
    pub id: u64,
    pub recipe: Recipe,
    /// Price in minor currency units (kopecks for RUB).
    pub price: u64,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Reservation(pub u64);

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Payment(pub u64);

#[derive(Debug, PartialEq, Eq)]
pub struct Coffee;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum IoError {
    Unavailable,
    Rejected,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum CoffeeError {
    Stock(IoError),
    Payment(IoError),
    PaymentTimedOut,
    Brew(MachineError),
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum MachineError {
    BrewFailed,
}

#[trait_variant::make(Send)]
pub trait Stock {
    async fn try_reserve(&self, recipe: &Recipe) -> Result<Reservation, IoError>;
    async fn release(&self, reservation: Reservation) -> Result<(), IoError>;
    async fn consume(&self, reservation: Reservation) -> Result<(), IoError>;
}

#[trait_variant::make(Send)]
pub trait Payments {
    async fn charge(&self, order_id: u64, amount: u64) -> Result<Payment, IoError>;
    async fn refund(&self, payment: Payment) -> Result<(), IoError>;
}

#[trait_variant::make(Send)]
pub trait Machine {
    async fn brew(&self, recipe: &Recipe) -> Result<Coffee, MachineError>;
}

pub struct CoffeeService<S, P, M> {
    pub stock: S,
    pub payments: P,
    pub machine: M,
}

impl<S: Stock, P: Payments, M: Machine> CoffeeService<S, P, M> {
    pub async fn make_coffee(&self, order: Order) -> Result<Coffee, CoffeeError> {
        let reservation = self
            .stock
            .try_reserve(&order.recipe)
            .await
            .map_err(CoffeeError::Stock)?;
        let payment = match tokio::time::timeout(
            std::time::Duration::from_secs(30),
            self.payments.charge(order.id, order.price),
        )
        .await
        {
            Ok(Ok(payment)) => payment,
            Ok(Err(error)) => {
                self.stock
                    .release(reservation)
                    .await
                    .map_err(CoffeeError::Stock)?;
                return Err(CoffeeError::Payment(error));
            }
            Err(_) => {
                self.stock
                    .release(reservation)
                    .await
                    .map_err(CoffeeError::Stock)?;
                return Err(CoffeeError::PaymentTimedOut);
            }
        };
        let coffee = match self.machine.brew(&order.recipe).await {
            Ok(coffee) => coffee,
            Err(error) => {
                self.payments
                    .refund(payment)
                    .await
                    .map_err(CoffeeError::Payment)?;
                self.stock
                    .release(reservation)
                    .await
                    .map_err(CoffeeError::Stock)?;
                return Err(CoffeeError::Brew(error));
            }
        };
        self.stock
            .consume(reservation)
            .await
            .map_err(CoffeeError::Stock)?;
        Ok(coffee)
    }
}
