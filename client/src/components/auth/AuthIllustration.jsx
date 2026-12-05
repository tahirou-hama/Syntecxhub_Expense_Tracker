
import { TrendingUp, ArrowUpRight } from 'lucide-react'

const monthlyData = [
  { month: 'Jan', income: 65, expense: 42 },
  { month: 'Feb', income: 80, expense: 56 },
  { month: 'Mar', income: 100, expense: 58 },
  { month: 'Apr', income: 76, expense: 62 },
  { month: 'May', income: 32, expense: 20 },
  { month: 'Jun', income: 84, expense: 67 },
  { month: 'Jul', income: 91, expense: 66 },
]

function AuthIllustration() {
  return (
    <aside className="auth-visual">
      <div className="visual-shape visual-shape-one" />
      <div className="visual-shape visual-shape-two" />

      <div className="visual-summary">
        <div className="summary-icon">
          <TrendingUp size={25} />
        </div>

        <div>
          <p>Track Your Income & Expenses</p>
          <h2>₣430,000</h2>
        </div>
      </div>

      <div className="visual-chart-card">
        <div className="chart-card-header">
          <div>
            <h3>All Transactions</h3>
            <p>Monthly financial overview</p>
          </div>

          <span className="chart-view-link">
            View More
            <ArrowUpRight size={15} />
          </span>
        </div>

        <div className="chart-area">
          <div className="chart-y-axis">
            <span>400</span>
            <span>300</span>
            <span>200</span>
            <span>100</span>
            <span>0</span>
          </div>

          <div className="chart-bars">
            {monthlyData.map((item) => (
              <div className="chart-column" key={item.month}>
                <div className="bar-group">
                  <div
                    className="bar income-bar"
                    style={{ height: `${item.income}%` }}
                  />
                  <div
                    className="bar expense-bar"
                    style={{ height: `${item.expense}%` }}
                  />
                </div>

                <span>{item.month}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="chart-legend">
          <span><i className="legend-income" /> Income</span>
          <span><i className="legend-expense" /> Expenses</span>
        </div>
      </div>
    </aside>
  )
}

export default AuthIllustration
