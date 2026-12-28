/** Put the Google Play address here once the app is live. The buttons follow. */
export const PLAY_URL = ''

export const PRIVACY_URL = 'https://sudhirvamsi.github.io/maviq/'
export const CONTACT_URL = 'https://github.com/sudhirvamsi/maviq/issues'

export const moneyViews = [
  { screen: 'expenses', name: 'Income and expenses', alt: 'Income and expenses for December with the balance for the month', text: 'Add an entry in a few taps. Or let MAVIQ read payment notifications from your SMS and UPI apps, if you turn that on.' },
  { screen: 'payments', name: 'Due dates', alt: 'Upcoming bills with one overdue and one due today', text: 'Rent, recharge, EMI, gas. Every bill sits in one list, and a reminder rings before you forget.' },
  { screen: 'reports', name: 'Monthly reports', alt: 'Monthly report with a chart of spending by category', text: 'Income, spending and savings on one page, split by category. Share it as a PDF when someone else needs to see it.' },
]

export const toolGroups = [
  { name: 'Money', line: 'Every rupee, in and out.', tools: [['expenses', 'Income & Expenses'], ['accounts', 'Bank Accounts'], ['tracker', 'Payment Tracker'], ['messages', 'Bank Messages'], ['payments', 'Due Dates'], ['budgets', 'Monthly Budget'], ['savings', 'Savings'], ['loans', 'Loans'], ['reports', 'Reports']] },
  { name: 'Daily life', line: 'The small things, remembered.', tools: [['notes', 'Notes'], ['shopping', 'Shopping List'], ['todo', 'To-do List'], ['birthdays', 'Birthdays'], ['medicine', 'Medicine']] },
  { name: 'Health', line: 'A little better each day.', tools: [['walking', 'Walking'], ['water', 'Water'], ['weight', 'Weight'], ['bmi', 'BMI'], ['health_notes', 'Health Notes']] },
  { name: 'Calculators', line: 'Answers without the maths.', tools: [['emi', 'EMI'], ['gst', 'GST'], ['interest', 'Interest'], ['discount', 'Discount'], ['percentage', 'Percentage'], ['age', 'Age'], ['date_difference', 'Dates']] },
]

/** One scene each; show is the name of the scene in world.js. */
export const features = [
  { id: 'daily', show: 'todo', look: 'daily flip', title: 'Tick it off. Forget nothing.', text: 'To-dos, personal notes and the shopping list, together on one page.', alt: 'A list on which things are being ticked off' },
  { show: 'birthday', look: 'party', title: 'Never miss a birthday.', text: 'Save the date once. MAVIQ reminds you when the day comes round.', alt: 'A birthday cake with confetti' },
  { show: 'medicine', look: 'daily flip', title: 'Medicine, right on time.', text: 'Set the times for each medicine and see how many doses are left today.', alt: 'An open medicine capsule' },
  { id: 'health', show: 'walk', look: 'health', title: 'Every step counts.', text: 'Set a step goal, record a walk with its route, and log your weight.', alt: 'Footsteps inside the ring of a step goal' },
  { show: 'water', look: 'sea flip', title: 'Drink up.', text: 'Log each glass and watch the day fill up towards your goal.', alt: 'A glass filling with water' },
]
