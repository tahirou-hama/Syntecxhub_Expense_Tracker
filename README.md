# Personal Finance Tracker

A responsive, browser-based personal finance application for managing income, expenses, and everyday financial activity.

## Overview

Personal Finance Tracker helps users record and organize their financial transactions, monitor income and expenses, and understand their spending habits through an interactive dashboard.

The application uses browser LocalStorage to save transaction data, allowing users to retain their records between browser sessions without requiring an account or backend server.

## Features

### Transaction Management
- Add income and expense transactions.
- Edit existing transactions.
- Delete transactions.
- Undo recently deleted transactions.
- Assign categories to transactions.
- Validate transaction amounts, descriptions, categories, and dates.

### Dashboard and Financial Insights
- View income, expenses, and balance summaries.
- Switch between monthly, yearly, and all-time views.
- Visualize financial activity using charts.
- Set and monitor a monthly spending limit.

### Transaction Organization
- Search transactions.
- Filter by transaction type.
- Sort transactions by date.
- Export all or filtered transactions to CSV.

### User Experience
- Responsive layout for desktop and mobile devices.
- Accessible form controls and keyboard navigation.
- Persistent data storage using LocalStorage.

## Technologies

- **HTML5** - Application structure.
- **CSS3** - Styling and responsive design.
- **JavaScript** - Application logic and interactivity.
- **Chart.js** - Financial data visualization.
- **LocalStorage** - Browser-based data persistence.

## Getting Started

### Prerequisites

- A modern web browser.
- Git (to clone the repository).

### Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/tahirou-hama/personal-finance-tracker-app.git
   ```

2. Navigate to the project directory:

   ```bash
   cd personal-finance-tracker-app
   ```

3. Open `index.html` in your web browser.

You can also open the project folder in Visual Studio Code and use a local development server if you prefer.

## Usage

1. Open the application in your browser.
2. Add income or expense transactions.
3. Select a category, enter a description and choose a date.
4. Review your financial summaries and charts.
5. Search, filter, or sort your transactions.
6. Set a monthly spending limit to monitor expenses.
7. Export your transaction records as a CSV file when needed.

## Data Storage

The application stores transaction data in the browser's LocalStorage.

- Data persists between browser sessions.
- Data is stored locally in the browser rather than in a remote database.
- Data is not automatically synchronized between devices or browsers.
- Clearing the browser's site data may permanently remove saved transactions.

## Project Structure

```text
personal-finance-tracker-app/
|-- index.html
|-- styles.css
|-- script.js
|-- README.md
```

## Future Improvements

Potential enhancements include:

- Transaction import and backup.
- Advanced financial reports.
- Budget planning by category.
- Optional cloud synchronization.

## License

No formal license has been specified for this project yet. All rights are reserved by the author unless otherwise stated.
