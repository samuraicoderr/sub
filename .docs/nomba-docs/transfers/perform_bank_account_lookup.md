Transfers
Perform bank account lookup

Open in Claude

Verify a recipient bank account number before initiating a transfer. Returns the account holder’s name. Always call this before a bank transfer so users can confirm the recipient.

POST

https://api.nomba.com
/
v1
/
transfers
/
bank
/
lookup

Try it
Perform bank account lookup

curl --request POST \
  --url https://api.nomba.com/v1/transfers/bank/lookup \
  --header 'Authorization: Bearer <token>' \
  --header 'Content-Type: application/json' \
  --header 'accountId: <accountid>' \
  --data '
{
  "accountNumber": "0554772814",
  "bankCode": "053"
}
'

200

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
    "accountNumber": "0554772814",
    "accountName": "M.A Animashaun"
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

Body
application/json
The request payload required to perform bank account lookup

A structure representing a bank account lookup request

​
accountNumber
stringrequired
The account number to be looked up.

Required string length: 10
Example:
"0554772814"

​
bankCode
stringrequired
The bankCode of the bank the account number belongs to. This can be obtained from a call to /v1/transfers/banks

Example:
"053"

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
A structure representing a bank account lookup result

Hide child attributes

​
data.accountNumber
string
The account number already looked up.

Required string length: 10
Example:
"0554772814"

​
data.accountName
string
The name on the account.

Example:
"M.A Animashaun"