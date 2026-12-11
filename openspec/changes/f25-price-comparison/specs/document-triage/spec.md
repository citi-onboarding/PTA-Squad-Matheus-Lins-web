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

### Requirement: A signed difference requires comparable units

The review SHALL highlight a nonzero signed PDF-minus-ERP difference only when both prices and known compatible units are available. It SHALL retain the backend alerts and SHALL NOT convert units.

#### Scenario: Printed price exceeds ERP price

- **WHEN** the units are known and compatible and the printed price exceeds the ERP price by 123456 cents
- **THEN** the review highlights the positive difference with a plus sign and the BRL amount R$ 1.234,56

#### Scenario: Printed price is below ERP price

- **WHEN** the units are known and compatible and the printed price is below the ERP price
- **THEN** the review highlights the negative difference with a minus sign and a BRL amount

#### Scenario: Equal prices

- **WHEN** both prices match in known compatible units
- **THEN** both prices appear without a highlighted difference

#### Scenario: Printed unit with punctuation or spacing

- **WHEN** the PDF prints a known unit with punctuation, spacing, accents or casing, such as "Un.", "pç" or " UND ", and the ERP unit is UN
- **THEN** the review reads the same unit as the backend proposal does and highlights a nonzero difference

#### Scenario: Different units

- **WHEN** the PDF shows R$ 1,49 per metre and the ERP shows R$ 74,50 per 50 m roll, with a raw difference of -7301 cents and no PRICE_DIFFERS alert
- **THEN** the review shows both original price and unit pairs without highlighting the raw difference or adding a warning
- **AND** any existing backend alert on a different-unit row remains visible when present

#### Scenario: Missing or unknown unit

- **WHEN** either price unit is missing or unknown, including when both unknown labels match
- **THEN** the review shows both available prices and usable unit labels with no highlighted difference or assertion of equivalence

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
