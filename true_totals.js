async function run() {
  const erpRes = await fetch('http://localhost:3001/api/generic/erp_payments');
  const erp = await erpRes.json();
  const crmRes = await fetch('http://localhost:3001/api/generic/crm_deals');
  const crm = await crmRes.json();

  let totalSucceeded = 0;
  let succeededCount = 0;
  
  for (const pi of erp.data) {
    if (pi.status === 'succeeded') {
      totalSucceeded += pi.amount;
      succeededCount++;
    }
  }

  const dealTotals = {};
  for (const deal of crm.data) {
    if (deal.dealstage === 'closedwon') {
      const name = deal.dealname;
      const amount = parseFloat(deal.amount);
      if (!dealTotals[name]) dealTotals[name] = 0;
      dealTotals[name] += amount;
    }
  }

  console.log("True Total Succeeded (Stripe): R$", totalSucceeded);
  console.log("True Succeeded Count:", succeededCount);
  console.log("True Deals (Closed Won - HubSpot):");
  for (const [name, amount] of Object.entries(dealTotals)) {
    console.log(`- ${name}: R$ ${amount}`);
  }
}
run();
