# IntentDesk

**Text classification** · Train a ticket classifier and inspect which words influenced its routing decision.

![Billing prediction for a refund request, word evidence and a leave-one-out confusion matrix](./preview.png)

**[Download app ZIP](https://github.com/bini804/IntentDesk/archive/refs/heads/main.zip)** · [Full-size preview](./preview.png) · [Tests](./test.cjs)

Extract the ZIP and open `index.html` in a browser. The app runs offline.

> **Try it** — Replace the ticket with **forgot password** and retrain. Watch the prediction move from Billing to Access.

## More experiments

1. The 12 example messages cover access, billing and delivery. The initial refund request goes to Billing.
2. Enter “forgot password” and select Train & classify. The top label becomes Access.
3. Try “xyzzy” to trigger manual review. Expand the audit errors to inspect held-out tickets that were missed.
4. Replace the training rows with your own examples using one label, a vertical bar and a message on each line. Add at least two messages per label.

## Model

Normalize Unicode with NFKC, lowercase, then split into runs of letters, marks and numbers. For a class c, the score is the log document prior plus the sum of log((word count in c + 1) / (token count in c + vocabulary size)) over known input tokens. Repeated words contribute repeatedly. Subtracting the largest log score before exponentiation stabilizes normalization. The evidence panel compares token likelihoods for the top two labels. It excludes the prior.

The audit refits once per example with that example held out. It rebuilds the vocabulary for each fold. Each abstention counts as an error. The default data yields 10 correct results out of 12. Scores are model estimates, not calibrated service guarantees. Word order, spelling variation and context can all affect routing. The small sample is for illustration. Use independent data before deploying.

The audit costs O(D × T) training work for D documents and T total tokens. Input caps keep this synchronous demo responsive. Export includes the current message, predictions, evidence, confusion matrix and misclassified examples.

## Tests

Run `node --test test.cjs` from the project folder using Node.js 20 or newer.
