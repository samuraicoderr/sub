Transfers
Perform wallet transfer from a sub account

Open in Claude

Transfer funds from a specific sub-account to another Nomba account (P2P). Near-instant settlement with no external processor. Sub-account transfers must be enabled by Nomba before use.

POST

https://api.nomba.com
/
v2
/
transfers
/
wallet
/
{subAccountId}

Try it
Perform wallet transfer from a sub account

curl --request POST \
  --url https://api.nomba.com/v2/transfers/wallet/{subAccountId} \
  --header 'Authorization: Bearer <token>' \
  --header 'Content-Type: application/json' \
  --header 'accountId: <accountid>' \
  --data '
{
  "amount": 3500,
  "receiverAccountId": "890022ce-bae0-45c1-9b9d-ee7872e6ca27",
  "merchantTxRef": "UNQ_123abGGhh5546",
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
    "amount": 5502,
    "meta": {
      "merchantTxRef": "3JVW2xJCjj443oannREBuTaXDdji",
      "api_client_id": "6a7bed88-7c93-4a1c-a445-f88edbca6489",
      "api_account_id": "01a10aeb-d989-460a-bbde-9842f2b4320f",
      "rrn": "230908151711"
    },
    "fee": 50,
    "timeCreated": "2023-09-08T14:17:13.634Z",
    "id": "API-P2P-C24AD-a6443bf0-011c-4bc2-b739-4a2e33e2a27b",
    "type": "p2p",
    "status": "SUCCESS"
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
The accountId to transfer from.

Body
application/json
The request payload required to perform a wallet transfer.

A structure representing an object required to post a wallet transfer.

​
amount
number<double>required
The amount to be transferred.

Example:
3500

​
receiverAccountId
string<uuid>required
The receiver's accountId.

Example:
"890022ce-bae0-45c1-9b9d-ee7872e6ca27"

​
merchantTxRef
stringrequired
Unique reference used to track a transaction from an external process.

This is an idempotency key and must be unique per transaction.

Example:
"UNQ_123abGGhh5546"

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
number<double>required
Transfer amount

Example:
5502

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
"2023-09-08T14:17:13.634Z"

​
data.id
stringrequired
Transfer ID

Example:
"API-P2P-C24AD-a6443bf0-011c-4bc2-b739-4a2e33e2a27b"

​
data.type
enum<string>required
Transaction type

Available options: withdrawal, purchase, transfer, p2p, online_checkout, qrt_credit, qrt_debit 
Example:
"p2p"

​
data.status
enum<string>required
Transaction status

Available options: SUCCESS, PENDING_BILLING, REFUND, CANCELLED, PAYMENT_FAILED, REVERSED_BY_VENDOR 
Example:
"SUCCESS"