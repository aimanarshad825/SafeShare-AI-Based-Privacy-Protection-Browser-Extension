const assert=require("node:assert/strict");
const {detect,protect,luhn}=require("../detector.js");
const has=(s,t)=>detect(s).some(x=>x.type===t);
assert(has("CNIC 12345-1234567-1","CNIC"));
assert(has("CNIC 1234512345671","CNIC"));
assert(has("Call 03001234567","PHONE"));
assert(has("Call +923001234567","PHONE"));
assert(has("Email farwah@example.com","EMAIL"));
assert(has("My name is Farwah Khan","PERSON"));
assert(luhn("4111111111111111"));
assert(has("Card 4111 1111 1111 1111","CARD"));
assert(!has("Only 123456","CNIC"));
const r=protect("My name is Farwah Khan. Email farwah@example.com. Again farwah@example.com.");
assert(r.output.includes("[PERSON_1]"));
assert.equal(r.counts.EMAIL,2);
assert(r.output.includes("[EMAIL_1]. Again [EMAIL_1]"));
assert.equal(protect("Email x@y.com",{email:false}).total,0);
console.log("PASS: SafeShare detector tests");
// Regression tests: original false positives and missed names from user demonstration.
for(const phrase of ["I am reporting an unusual login attempt.", "I am writing this message.", "I am experiencing problems.", "I am concerned about my privacy."]){
 assert(!detect(phrase).some(x=>x.type==="PERSON"),"False name detection: "+phrase);
}
const incident=`I am reporting an unusual login attempt involving a customer account. The account belongs to Sara Ahmed, who registered with the email sara.ahmed@example.org. Her registered mobile number is 03211234567.
The customer then contacted our support employee, Bilal Hassan, through the help desk.
Customer: Sara Ahmed
Email: sara.ahmed@example.org
National ID: 54321-7654321-9
Emergency contact: Usman Ali
Bilal Hassan reviewed the case.`;
const incidentResult=protect(incident);
assert(incidentResult.output.includes("I am reporting"),"Original text was changed incorrectly");
for(const n of ["Sara Ahmed","Bilal Hassan","Usman Ali"]){
 assert(!incidentResult.output.includes(n),"Missed name: "+n);
}
assert.equal(incidentResult.counts.PERSON,5);
const student=`My name is Farwah Khan. I am writing this message because I am experiencing problems. My class representative, Ayesha Malik, helped. My brother, Ahmed Khan, called. I am concerned about the risk.`;
const studentResult=protect(student);
assert.equal(studentResult.counts.PERSON,3);
assert(studentResult.output.includes("I am writing this message"));
assert(studentResult.output.includes("I am experiencing problems"));
assert(studentResult.output.includes("I am concerned about the risk"));
console.log("PASS: name detection regression tests");
