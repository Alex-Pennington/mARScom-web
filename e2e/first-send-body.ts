// The body of the first send journey's message (first-send.spec.ts types Subject "s" and Text "5"), in the form of the
// station's service:
//   - GENADMIN, where the service has it: the SUBJ and GENTEXT/REMARKS lines;
//   - free text, where the service's new message is that: the whole text between the BT lines is the marking, then
//     "S" (the subject), then "5", in capitals (ACP 127 plaindress carries capitals only). Both lines are short, so
//     nowhere else in a message counts.
const GENADMIN = /SUBJ\/s\/\/\s+GENTEXT\/REMARKS\/5\/\//i;
const FREE_TEXT = /(^|\n)BT\nUNCLAS\nS\n5\nBT(\n|$)/;

export const isFirstSend = (body: string): boolean => GENADMIN.test(body) || FREE_TEXT.test(body.replace(/\r/g, ''));
