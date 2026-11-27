use serde::{Deserialize, Serialize};

pub mod core;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(try_from = "String", into = "String")]
pub struct Id(pub u64);

impl TryFrom<String> for Id {
    type Error = String;

    fn try_from(text: String) -> Result<Self, Self::Error> {
        if !text.bytes().all(|digit| digit.is_ascii_digit()) {
            return Err(String::from("expected decimal digits in ID"));
        }
        text.parse::<u64>()
            .map(Self)
            .map_err(|error| error.to_string())
    }
}

impl From<Id> for String {
    fn from(id: Id) -> Self {
        id.0.to_string()
    }
}

#[derive(Clone, Copy, Debug, Serialize, Deserialize)]
pub enum Recipe {
    Espresso,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Order {
    pub id: Id,
    pub recipe: Recipe,
    /// Price in rubles (RUB), represented exactly as a decimal.
    pub price: bigdecimal::BigDecimal,
}
