## ADDED Requirements

### Requirement: The order review compares available PDF and ERP prices

For F25 (US-025), the unconfirmed order review SHALL add “Preço PDF / ERP” to “Itens lidos” when any proposal item has a printed price. Each row SHALL identify the source of each available price and show it in Brazilian reais (RN-13).

#### Scenario: All printed prices are missing

- **WHEN** the unconfirmed proposal has no printed prices
- **THEN** the review omits the price comparison and its notice

#### Scenario: Only some items have prices from the PDF

- **WHEN** one item has both prices, another has only the ERP price, an unlinked item has only a printed price, and a fourth item has neither price
- **THEN** the column appears and each row shows only its available prices, with no difference for rows missing either operand

#### Scenario: Zero is a price

- **WHEN** a zero printed price is the only printed price in the proposal
- **THEN** the column appears and the row shows the printed price as R$ 0,00
- **AND** a zero ERP price is also displayed as R$ 0,00 when present

### Requirement: The review shows the difference and conversion the API computed

The review SHALL highlight a nonzero `priceDifferenceCents` with its sign in BRL and SHALL show no difference when it is zero or null. Unit conversion and comparability belong to the backend (RN-19, PM decision of 2026-12-11): the review SHALL NOT read unit labels to decide what to show. When the API reports `metresPerRoll`, the review SHALL show the printed price as printed and its conversion `printedPriceInErpUnitCents` per ERP unit of that length. It SHALL retain the backend alerts.

#### Scenario: Printed price exceeds ERP price

- **WHEN** the API reports a difference of 123456 cents
- **THEN** the review highlights the positive difference with a plus sign and the BRL amount R$ 1.234,56

#### Scenario: Printed price is below ERP price

- **WHEN** the API reports a negative difference
- **THEN** the review highlights the negative difference with a minus sign and a BRL amount

#### Scenario: Equal prices

- **WHEN** the API reports a difference of zero
- **THEN** both prices appear without a highlighted difference

#### Scenario: Price per metre against a price per roll

- **WHEN** the PDF prints R$ 3,20 per `metros`, the API converts it to R$ 320,00 per RL of 100 m, and the ERP sells the roll for R$ 299,00
- **THEN** the row shows "R$ 3,20 metros", "= R$ 320,00 por RL de 100 m", "R$ 299,00 RL" and the highlighted difference +R$ 21,00, next to the backend alert

#### Scenario: Units the API cannot compare

- **WHEN** the API returns a null difference because the printed unit `cx` cannot be compared with the ERP unit `UN`
- **THEN** the review shows both prices with their units and no difference or conversion

#### Scenario: Unit labels are not read by the portal

- **WHEN** the API reports a difference for unit labels the portal does not know
- **THEN** the review highlights that difference

### Requirement: The comparison is advisory and ends with draft confirmation

The review SHALL show the proposal total from the ERP and the notice “Preços impressos no PDF não valem para o pedido” alongside the comparison. Draft confirmation SHALL continue to use official ERP pricing (RN-05).

#### Scenario: Official proposal total

- **WHEN** the printed total differs from the ERP total
- **THEN** the review shows the ERP total as official and includes the printed-price notice

#### Scenario: Confirming and revisiting the document

- **WHEN** the seller corrects and successfully confirms a proposal with PDF prices
- **THEN** the existing flow opens the draft with ERP pricing
- **AND** the comparison is absent in the draft and on returning to the confirmed triage detail

#### Scenario: Keyboard review on a narrow screen

- **WHEN** the seller reviews a priced proposal at 390 CSS px using the keyboard
- **THEN** the screen retains identifiable price sources, visible focus, and labelled review controls without horizontal page scrolling

### Requirement: Document detail remains compatible across backend versions

The portal SHALL support the additive proposal fields on the existing document detail response. Missing additive keys in older responses SHALL be treated as unavailable values.

#### Scenario: Published response and legacy response

- **WHEN** the API returns nullable F25 fields with valid types or omits those keys on the legacy response
- **THEN** the document detail remains usable in both cases with the available prices

#### Scenario: Invalid additive fields

- **WHEN** the API returns an F25 field with an invalid type or fractional cents
- **THEN** the existing invalid-response behavior applies
