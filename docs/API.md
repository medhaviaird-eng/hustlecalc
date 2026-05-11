# HustleCalc API Documentation

Version: 1.0.0
Base URL: `https://hustlecalc.io/api`

All endpoints support:
- CORS headers for cross-origin requests
- Security headers (X-Content-Type-Options, X-Frame-Options, etc.)
- Rate limiting (see individual endpoint limits)
- JSON request/response format

## Authentication

No authentication required for any endpoint.

## Rate Limiting

Rate limits are per-IP and reset every 60 seconds. Limits vary by endpoint:
- `/uk-tax/*`: 100 requests/minute (50 for `/compare`)
- `/waitlist`: 30 requests/minute
- `/calculations`: 100 requests/minute

When rate limited, the API returns:
```json
{
  "error": "Too many requests"
}
```
With headers: `Retry-After`, `X-RateLimit-Remaining`

---

## UK Tax Calculators

### Income Tax

**`GET /api/uk-tax/income-tax`**

Calculate income tax on gross income with optional pension relief.

**Query Parameters:**

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `grossAnnual` | number | Yes | — | Gross annual income (£) |
| `country` | string | No | `"england"` | Country: `england`, `scotland`, `wales`, `northern_ireland` |
| `pensionAnnual` | number | No | `0` | Annual pension contribution to subtract via salary sacrifice |

**Response:**
```json
{
  "incomeTax": 0,
  "taxBands": [
    {
      "band": "Basic Rate",
      "rate": 0.2,
      "taxableInBand": 0,
      "taxInBand": 0,
      "cumulativeTax": 0
    }
  ]
}
```

**Example Request:**
```
GET /api/uk-tax/income-tax?grossAnnual=50000&country=england&pensionAnnual=5000
```

---

**`POST /api/uk-tax/income-tax`**

Calculate income tax on taxable (post-deduction) income.

**Request Body:**
```json
{
  "taxableIncome": 45000,
  "country": "england"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `taxableIncome` | number | Yes | Taxable income after deductions (£) |
| `country` | string | No | Country: `england`, `scotland`, `wales`, `northern_ireland` |

**Response:**
```json
{
  "incomeTax": 0
}
```

---

### National Insurance

**`POST /api/uk-tax/national-insurance`**

Calculate Class 1 Employee National Insurance contributions.

**Request Body:**
```json
{
  "grossAnnual": 50000
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `grossAnnual` | number | Yes | Gross annual income (£) |

**Response:**
```json
{
  "ni": 0,
  "monthlyNI": 0,
  "weeklyNI": 0,
  "niBands": [
    {
      "band": "Primary Band (8%)",
      "rate": 0.08,
      "incomeInBand": 0,
      "contribution": 0
    }
  ]
}
```

**NI Bands (2024-25):**
- Primary Threshold: £12,570/year
- Upper Earnings Limit: £50,270/year
- Main rate: 8% between Primary Threshold and UEL
- Upper rate: 2% above UEL

---

### Stamp Duty

**`POST /api/uk-tax/stamp-duty`**

Calculate Stamp Duty Land Tax (SDLT), Land and Buildings Transaction Tax (LBTT) for Scotland, or Welsh Land Transaction Tax (WLT).

**Request Body:**
```json
{
  "propertyPrice": 350000,
  "isFirstTimeBuyer": false,
  "isAdditionalProperty": false,
  "country": "england"
}
```

| Field | Type | Required | Default | Description |
|-------|------|----------|---------|-------------|
| `propertyPrice` | number | No | 350000 | Property price in £ (0–100,000,000) |
| `isFirstTimeBuyer` | boolean | No | false | First-time buyer relief applies |
| `isAdditionalProperty` | boolean | No | false | Additional property surcharge (3%) |
| `country` | string | No | `"england"` | Country: `england`, `scotland`, `wales`, `northern_ireland` |

**Response:**
```json
{
  "propertyPrice": 350000,
  "stampDuty": 7500,
  "effectiveRate": 0.0214,
  "breakdown": [
    { "label": "Nil rate", "amount": 0 },
    { "label": "£125k-£250k at 2%", "amount": 2500 },
    { "label": "£250k-£925k at 5%", "amount": 5000 }
  ],
  "country": "england",
  "taxYear": "2024-25"
}
```

**Rate Thresholds (England, 2024-25):**
- Nil rate: first £125,000
- 2%: £125,001–£250,000
- 5%: £250,001–£925,000
- 10%: £925,001–£1,500,000
- 12%: above £1,500,000
- First-time buyer: nil rate up to £425,000, 5% on £425,001–£625,000

---

### Student Loan

**`POST /api/uk-tax/student-loan`**

Project student loan repayment over 30 years with salary growth.

**Request Body:**
```json
{
  "grossAnnual": 35000,
  "loanAmount": 45000,
  "plan": "plan2",
  "salaryGrowth": 3
}
```

| Field | Type | Required | Default | Description |
|-------|------|----------|---------|-------------|
| `grossAnnual` | number | No | 35000 | Gross annual income (£) |
| `loanAmount` | number | No | 45000 | Outstanding loan amount (£) |
| `plan` | string | No | `"plan2"` | Plan type: `none`, `plan1`, `plan2`, `plan4`, `postgraduate` |
| `salaryGrowth` | number | No | 3 | Annual salary growth rate (%) |

**Response:**
```json
{
  "grossAnnual": 35000,
  "loanAmount": 45000,
  "plan": "plan2",
  "salaryGrowth": 3,
  "threshold": 27295,
  "annualRepayment": 770.5,
  "monthlyRepayment": 64.21,
  "yearsToRepay": 28,
  "totalPaid": 22040,
  "forgiven": false,
  "finalBalance": 0,
  "yearlyData": [
    { "year": 1, "balance": 44229.5 },
    { "year": 2, "balance": 43449.38 }
  ],
  "taxYear": "2024-25"
}
```

**Plan Thresholds (2024-25):**
- Plan 1: £24,990/year
- Plan 2: £27,295/year
- Plan 4 (Scotland): £31,395/year
- Postgraduate: £21,000/year

All plans use 9% repayment rate.

---

### Tax Compare

**`POST /api/uk-tax/compare`**

Compare two tax scenarios side-by-side.

**Request Body:**
```json
{
  "scenarioA": {
    "grossAnnual": 50000,
    "country": "england",
    "studentLoanPlan": "plan2",
    "pensionContributionAnnual": 0
  },
  "scenarioB": {
    "grossAnnual": 50000,
    "country": "england",
    "studentLoanPlan": "none",
    "pensionContributionAnnual": 5000
  }
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `scenarioA` | object | No | First scenario (defaults to empty) |
| `scenarioB` | object | No | Second scenario (defaults to empty) |

**Scenario Object:**
| Field | Type | Description |
|-------|------|-------------|
| `grossAnnual` | number | Gross annual income (£) |
| `country` | string | Country: `england`, `scotland`, `wales`, `northern_ireland` |
| `studentLoanPlan` | string | `none`, `plan1`, `plan2`, `plan4`, `postgraduate` |
| `pensionContributionAnnual` | number | Annual pension contribution (£) |
| `salarySacrificeAnnual` | number | Annual salary sacrifice amount (£) |
| `giftAidAnnual` | number | Annual Gift Aid donations (£) |

**Response:**
```json
{
  "scenarioA": {
    "input": {},
    "result": {}
  },
  "scenarioB": {
    "input": {},
    "result": {}
  },
  "diff": {
    "grossAnnual": 0,
    "netAnnual": 0,
    "netMonthly": 0,
    "incomeTax": 0,
    "nationalInsurance": 0,
    "studentLoan": 0,
    "effectiveRate": 0
  },
  "taxYear": "2026-27"
}
```

---

## Other Endpoints

### Waitlist

**`POST /api/waitlist`**

Subscribe to the HustleCalc waitlist.

**Request Body:**
```json
{
  "email": "user@example.com"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `email` | string | Yes | Valid email address |

**Response (success):**
```json
{
  "success": true,
  "message": "You are on the list!"
}
```

**Response (error):**
```json
{
  "error": "Invalid email format"
}
```
Status: 400

---

### Calculation History

**`GET /api/calculations`**

Retrieve calculation history for the current user.

**Headers:**
| Header | Description |
|--------|-------------|
| `x-user-id` | Optional user identifier (defaults to IP-based key) |

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `limit` | number | 20 | Number of records to return (1–50) |

**Response:**
```json
{
  "records": [
    {
      "id": "calc_abc123",
      "calculatorSlug": "income-tax",
      "inputs": { "grossAnnual": 50000 },
      "results": { "incomeTax": 7400 },
      "createdAt": "2025-05-11T10:30:00.000Z"
    }
  ],
  "count": 1,
  "userKey": "user_abc123"
}
```

---

**`POST /api/calculations`**

Save a calculation to history.

**Request Body:**
```json
{
  "calculatorSlug": "income-tax",
  "inputs": { "grossAnnual": 50000, "country": "england" },
  "results": { "incomeTax": 7400, "netAnnual": 42600 }
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `calculatorSlug` | string | Yes | Calculator identifier (max 100 chars) |
| `inputs` | object | No | Calculation inputs |
| `results` | object | No | Calculation results |

**Response:**
```json
{
  "id": "calc_abc123",
  "createdAt": "2025-05-11T10:30:00.000Z",
  "message": "Calculation saved"
}
```
Status: 201

---

## Health Endpoints

All calculator endpoints have a GET handler for health checks:

**`GET /api/uk-tax/income-tax`**
```json
{
  "status": "ok",
  "endpoint": "income-tax",
  "method": "GET/POST available"
}
```

---

## Error Codes

| HTTP Status | Error | Description |
|-------------|-------|-------------|
| 400 | `Invalid JSON body` | Request body is not valid JSON |
| 400 | `Email is required` | Waitlist: email field missing |
| 400 | `Invalid email format` | Waitlist: email fails validation |
| 400 | `calculatorSlug is required` | Calculations: missing slug |
| 429 | `Too many requests` | Rate limit exceeded |
| 500 | `Email service not configured` | Loops API keys not set |
| 500 | `Failed to subscribe` | Loops API error |

---

## Tax Year

All UK tax endpoints default to **2024-25** rates unless otherwise specified in the response.