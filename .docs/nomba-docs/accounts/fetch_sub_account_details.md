Accounts
Fetch sub account details

Open in Claude

You can use this endpoint to get details of a sub account.

GET

https://api.nomba.com
/
v1
/
accounts
/
sub-account-details

Try it
Fetch sub account details

curl --request GET \
  --url https://api.nomba.com/v1/accounts/sub-account-details \
  --header 'Authorization: Bearer <token>' \
  --header 'accountId: <accountid>'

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
    "createdAt": "2023-09-04T07:09:06.900Z",
    "accountId": "fc81b80e-e607-4b86-8591-840925191733",
    "accountHolderId": "01a10aeb-d989-460a-bbde-9842f2b4320f",
    "accountRef": "1oWbJQQHLyQqqf1SwxjSpudeA21",
    "bvn": "12234412345",
    "status": "ACTIVE",
    "type": "virtual",
    "accountName": "Daniel Scorsese",
    "currency": "NGN",
    "banks": [
      {
        "bankAccountNumber": "93910",
        "bankName": "Sterling Bank",
        "bankAccountName": "Nomba/Ifeoluwa Adeboye"
      }
    ]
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

Query Parameters
​
accountId
string<uuid>
The id of the sub account whose details is to be fetched

​
accountRef
string<uuid>
The unique reference you passed when creating the sub account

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
Hide child attributes

​
data.createdAt
string<date-time>required
Creation timestamp

Example:
"2023-09-04T07:09:06.900Z"

​
data.accountId
stringrequired
Account ID

Required string length: 36
Example:
"fc81b80e-e607-4b86-8591-840925191733"

​
data.accountHolderId
stringrequired
Account holder ID

Required string length: 36
Example:
"01a10aeb-d989-460a-bbde-9842f2b4320f"

​
data.accountRef
stringrequired
Account reference

Required string length: 16 - 64
Example:
"1oWbJQQHLyQqqf1SwxjSpudeA21"

​
data.bvn
stringrequired
Bank Verification Number (BVN)

Required string length: 11
Example:
"12234412345"

​
data.status
enum<string>required
Account status

Available options: ACTIVE, INACTIVE, SUSPENDED, PND, BLACKLISTED 
Example:
"ACTIVE"

​
data.type
enum<string>required
Account type

Available options: virtual, outlet 
Example:
"virtual"

​
data.accountName
stringrequired
Account holder's name

Required string length: 8 - 64
Example:
"Daniel Scorsese"

​
data.currency
enum<string>required
Currency code

Available options: NGN 
Required string length: 3
Example:
"NGN"

​
data.banks
object[]required
List of associated bank accounts

Show child attributes