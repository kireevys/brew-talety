use serde::{Deserialize, Serialize};

pub mod core;

#[derive(Clone, Copy, Debug, Serialize, Deserialize)]
pub enum Recipe {
    Espresso,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Order {
    pub id: u64,
    pub recipe: Recipe,
    /// Price in rubles (RUB), represented exactly as a decimal.
    pub price: bigdecimal::BigDecimal,
}
