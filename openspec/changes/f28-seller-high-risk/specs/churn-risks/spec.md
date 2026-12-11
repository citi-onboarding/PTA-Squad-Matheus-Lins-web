## ADDED Requirements

### Requirement: The seller's home screen shows a high-risk block

`/clientes` SHALL show a "Seus clientes em risco alto" block at the top of
the page, above the customer search, to the seller, whatever the search term
is (US-028). The block MUST NOT be shown to managers or finance, and the
portal MUST NOT request the customers at risk for them on `/clientes` (they
use `/clientes-em-risco`, F27).

#### Scenario: Seller sees the block above the search

- **WHEN** a seller opens `/clientes` and the API returns customers at high risk
- **THEN** the "Seus clientes em risco alto" block appears above the customer search

#### Scenario: Block stays while searching

- **WHEN** a seller opens `/clientes?q=Alfa` and the API returns customers at high risk
- **THEN** the block appears and the search results for "Alfa" appear below it

#### Scenario: Manager and finance do not see the block

- **WHEN** a manager or finance opens `/clientes`
- **THEN** no "Seus clientes em risco alto" block appears and no request for the customers at risk is made

### Requirement: The block lists the seller's high-risk customers with reason and date

The block SHALL list the customers the API returns for the high band, in the
order returned (highest risk first). Each customer SHALL show its legal name
and code, the "Alto" band badge, the main reason, and the calculation date as
"Calculado em dd/mm/aaaa" in the America/Recife time zone. Choosing a customer
SHALL open its record at `/clientes/{code}`. The portal MUST show only the
customers the API returns; the API restricts the listing to the seller's
portfolio (RN-08).

#### Scenario: Three high-risk customers with reason and date

- **WHEN** a seller opens `/clientes` and the API returns three high-risk customers, each with a main reason and a calculation date
- **THEN** the block lists the three in the order returned, each with name, code, "Alto", its main reason, and "Calculado em" with its date

#### Scenario: Customer of another portfolio is not shown

- **WHEN** a seller opens `/clientes` and the API, which leaves out other portfolios, returns only the seller's high-risk customer
- **THEN** the block lists only that customer and no customer of another portfolio

#### Scenario: Choosing a customer opens the record

- **WHEN** the seller chooses a customer in the block
- **THEN** the customer record `/clientes/{code}` of that customer opens

### Requirement: The block shows five customers and expands to all

The block SHALL show at most the first 5 customers. With more than 5, it SHALL
offer "Ver todos (N)", where N is the number of customers at high risk;
choosing it SHALL show all N customers in the block and offer "Mostrar menos",
which SHALL show the first 5 again. With 5 or fewer, neither control SHALL be
shown.

#### Scenario: Seven customers collapse to five

- **WHEN** the API returns seven high-risk customers
- **THEN** the block shows the first five and "Ver todos (7)"

#### Scenario: Ver todos shows every customer

- **WHEN** the seller chooses "Ver todos (7)"
- **THEN** the block shows all seven customers and "Mostrar menos"

#### Scenario: Mostrar menos collapses again

- **WHEN** the seller chooses "Mostrar menos" after expanding
- **THEN** the block shows the first five customers and "Ver todos (7)" again

#### Scenario: Five or fewer show no control

- **WHEN** the API returns five high-risk customers
- **THEN** the block shows the five and neither "Ver todos" nor "Mostrar menos"

### Requirement: The block tells no high risk apart from no calculation

When the API returns no customer at high risk, the portal SHALL ask for the
medium band and, if it is also empty, for the low band, to learn whether the
seller's portfolio has a calculation. When a medium or low customer exists,
the block SHALL read "Nenhum cliente da sua carteira está em risco alto.".
When the three bands are empty, the block MUST NOT be shown. When the high
band has customers, the portal MUST NOT ask for the other bands.

#### Scenario: Calculation without high risk

- **WHEN** a seller opens `/clientes`, the API returns no high-risk customer, and it returns a medium or low customer
- **THEN** the block reads "Nenhum cliente da sua carteira está em risco alto."

#### Scenario: No calculation hides the block

- **WHEN** a seller opens `/clientes` and the API returns no customer in the high, medium, or low band
- **THEN** no "Seus clientes em risco alto" block appears and the customer search works

#### Scenario: High-risk customers need no other band

- **WHEN** a seller opens `/clientes` and the API returns high-risk customers
- **THEN** the portal does not ask for the medium or low band

### Requirement: A failure in the block keeps the search working

When a request for the customers at risk fails or returns an invalid
response, the block SHALL read "Não foi possível carregar os clientes em
risco." with a "Tentar de novo" action, and the customer search on the same
screen MUST keep working. Choosing "Tentar de novo" SHALL ask again and show
the result. The block MUST NOT show the API's own error text.

#### Scenario: API error with the search still working

- **WHEN** a seller opens `/clientes`, the request for the customers at risk fails, and the seller searches for a customer
- **THEN** the block reads "Não foi possível carregar os clientes em risco." with "Tentar de novo", and the search results appear

#### Scenario: Trying again shows the customers

- **WHEN** the seller chooses "Tentar de novo" and the API now returns high-risk customers
- **THEN** the block lists them

### Requirement: The block fits narrow screens and the keyboard

The block SHALL fit a 390 px wide screen without horizontal scrolling, with
long names, codes, and reasons wrapping. The band badge of every customer SHALL keep
the same place, at the end of the first line of its item, whatever the length
of the name and code. Each customer and the "Ver todos" and
"Tentar de novo" controls SHALL be reachable and usable with the keyboard,
and the block SHALL be announced by its title. Expanding with the keyboard
SHALL focus the first newly revealed customer. Forward Tab navigation SHALL
reach the remaining newly revealed customers in order.

#### Scenario: Narrow screen without horizontal scrolling

- **WHEN** a seller opens `/clientes` at 390 px wide with a high-risk customer whose name and reason are long
- **THEN** the page has no horizontal scrolling and the block passes the automated accessibility check

#### Scenario: A long customer code wraps

- **WHEN** a seller opens `/clientes` at 390 px wide with a high-risk customer whose code has 40 consecutive characters
- **THEN** the complete code is visible inside the item and the page has no horizontal scrolling

#### Scenario: Badge in the same place for short and long names

- **WHEN** a seller opens `/clientes` at 390, 768, or 1280 px wide and the block lists customers with short and long names
- **THEN** every "Alto" badge has the same right edge and its top lines up with the first line of its customer's name

#### Scenario: Keyboard use

- **WHEN** the seller moves through the block with the keyboard
- **THEN** each customer link and "Ver todos (N)" receive focus in order and open or expand with Enter

#### Scenario: Keyboard navigation continues through newly revealed customers

- **WHEN** the seller presses Enter on "Ver todos (7)" after tabbing through the first five links
- **THEN** focus moves to the sixth customer, Tab reaches the seventh, and Enter opens the seventh customer's record
