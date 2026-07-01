Transfers
Perform bank account transfer from the sub account

Open in Claude

Initiate a bank transfer from a specific sub-account. Useful when managing multiple balances under your main account. Sub-account transfers must be enabled by Nomba before use. Sub-accounts can only be created from the Nomba dashboard.

POST

https://api.nomba.com
/
v2
/
transfers
/
bank
/
{subAccountId}

Try it
Perform bank account transfer from the sub account

curl --request POST \
  --url https://api.nomba.com/v2/transfers/bank/{subAccountId} \
  --header 'Authorization: Bearer <token>' \
  --header 'Content-Type: application/json' \
  --header 'accountId: <accountid>' \
  --data '
{
  "amount": 3500,
  "accountNumber": "0554772814",
  "accountName": "M.A Animashaun",
  "bankCode": "058",
  "merchantTxRef": "UNQ_123abGGhh5546",
  "senderName": "Nightly Post",
  "narration": "Testing Payment"
}
'

200

201

400

401

403

404

429

500
{
  "code": "00",
  "description": "Success",
  "data": {
    "amount": "1.0",
    "meta": {
      "api_rrn": "2309081xxxxxx",
      "narration": "Testing",
      "recipientName": "John doe",
      "sender_name": "Nightly Post",
      "merchantTxRef": "3JVW2xJCjj443oannREBuTaXDdji",
      "api_client_id": "6a7bed88-7c93-4a1c-a445-f88edbca6489",
      "currency": "NGN",
      "hooksEligible": "true",
      "banking_entity_id": "842f2b4320f",
      "banking_entity_user_id": "01a10aeb-d989-460a-bbde-9842f2b4320f",
      "banking_entity_type": "9842f2b4320f",
      "self_transaction": "true",
      "transactionCategory": "128735648",
      "accountNumber": "0127667384",
      "bankName": "GTbank",
      "bankCode": "058",
      "sessionId": "",
      "user_referral_code": "HABI76745",
      "amount_charged": "21.0",
      "paymentVendor": "Wallet",
      "wallet_balance": "5.38",
      "wallet_currency": "NGN",
      "paymentVendorReference": "01a10aeb-d989-460a-bbde-9840f",
      "agent_commission": "0.0",
      "useV2Fulfilment": "true"
    },
    "fee": 50,
    "timeCreated": "2026-03-08T14:17:13.634Z",
    "id": "API-TRANSFER-C24AD-a6443bf0-011c-4bc2-b739-4a2e33e2a27b",
    "type": "transfer",
    "status": "SUCCESS",
    "source": "api",
    "sourceUserId": "11ec45a1-1fe5-44f5-8baf-cxxxxxxxxxx",
    "customerBillerId": "010784xxxx",
    "productId": "058"
  }
}
Authorizations
​
Authorization
stringheaderrequired
Nomba authenticates API calls with OAuth2 HTTP bearer tokens. There are two methods of authentication; Client-Credentials method and PKCE (Proof Key for Code Exchange) method. In each of the methods, You will get an ACCESS_TOKEN. You need to use an "Authorization" HTTP header to provide your ACCESS_TOKEN. For example: Authorization: {ACCESS_TOKEN}.

Headers
​
accountId
string<uuid>required
The parent accountId of the business.

Example:
"890022ce-bae0-45c1-9b9d-ee7872e6ca27"

Path Parameters
​
subAccountId
stringrequired
The sub accountId to transfer from.

Body
application/json
The request payload required to perform bank account transfer.

A structure representing an object required to post a bank account transfer.

​
amount
number<double>required
The amount to be transferred.

Example:
3500

​
accountNumber
stringrequired
The destination bank account number.

Required string length: 10
Example:
"0554772814"

​
accountName
stringrequired
The name on the account.

Example:
"M.A Animashaun"

​
bankCode
stringrequired
The code of the recipient bank.

Example:
"058"

​
merchantTxRef
stringrequired
Unique reference used to track a transaction from an external process.

This is an idempotency key and must be unique per transaction.

Example:
"UNQ_123abGGhh5546"

​
senderName
string
Sender name

Example:
"Nightly Post"

​
narration
string
The payment narration

Example:
"Testing Payment"

Response

200

application/json
OK - your request was successful.

​
code
stringrequired
Response Code

Example:
"00"

​
description
stringrequired
Response description

Example:
"Success"

​
data
objectrequired
Transfer data

Hide child attributes

​
data.amount
stringrequired
Amount to be transfer

Example:
"1.0"

​
data.meta
objectrequired
Transaction meta data

Show child attributes

​
data.fee
number<double>required
Transfer fee

Example:
50

​
data.timeCreated
string<date-time>required
Creation timestamp

Example:
"2026-03-08T14:17:13.634Z"

​
data.id
stringrequired
Transfer ID

Example:
"API-TRANSFER-C24AD-a6443bf0-011c-4bc2-b739-4a2e33e2a27b"

​
data.type
enum<string>required
Transaction type

Available options: withdrawal, purchase, transfer, p2p, online_checkout, qrt_credit, qrt_debit 
Example:
"transfer"

​
data.status
enum<string>required
Transaction status

Available options: SUCCESS, PENDING_BILLING 
Example:
"SUCCESS"

​
data.source
string
Trnsfer source could be web, api etc..

Example:
"api"

​
data.sourceUserId
string
Source user ID

Example:
"11ec45a1-1fe5-44f5-8baf-cxxxxxxxxxx"

​
data.customerBillerId
string
Customer biller ID

Example:
"010784xxxx"

​
data.productId
string
A unique number for the product

Example:
"058"