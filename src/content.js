/** Put the Google Play address here once the app is live. The buttons follow. */
export const PLAY_URL = ''

export const PRIVACY_URL = 'https://sudhirvamsi.github.io/maviq/'
export const CONTACT_URL = 'https://github.com/sudhirvamsi/maviq/issues'

export const moneySteps = [
  { screen: 'expenses', alt: 'Income and expenses for December with the balance for the month', title: 'See where it goes.', text: 'Add income and expenses in a few taps. Or let MAVIQ read payment notifications from your SMS and UPI apps, if you turn that on.' },
  { screen: 'payments', alt: 'Upcoming bills with one overdue and one due today', title: 'Pay on time.', text: 'Rent, recharge, EMI, gas. Every due date sits in one list, and a reminder rings before you forget.' },
  { screen: 'reports', alt: 'Monthly report with a chart of spending by category', title: 'Close the month knowing.', text: 'Income, spending and savings on one page, split by category. Share it as a PDF when someone else needs to see it.' },
]

export const toolGroups = [
  { name: 'Money', tools: [['expenses', 'Income & Expenses'], ['accounts', 'Bank Accounts'], ['tracker', 'Payment Tracker'], ['messages', 'Bank Messages'], ['payments', 'Due Dates'], ['budgets', 'Monthly Budget'], ['savings', 'Savings'], ['loans', 'Loans'], ['reports', 'Reports']] },
  { name: 'Daily life', tools: [['notes', 'Notes'], ['shopping', 'Shopping List'], ['todo', 'To-do List'], ['birthdays', 'Birthdays'], ['medicine', 'Medicine']] },
  { name: 'Health', tools: [['walking', 'Walking'], ['water', 'Water'], ['weight', 'Weight'], ['bmi', 'BMI'], ['health_notes', 'Health Notes']] },
  { name: 'Calculators', tools: [['emi', 'EMI'], ['gst', 'GST'], ['interest', 'Interest'], ['discount', 'Discount'], ['percentage', 'Percentage'], ['age', 'Age'], ['date_difference', 'Dates']] },
]
