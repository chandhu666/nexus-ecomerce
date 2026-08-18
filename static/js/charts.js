/* ==========================================================================
   NEXUS CHARTS VISUALIZER MODULE (Chart.js wrapper)
   ========================================================================== */

let revenueChartInstance = null;
let categoryChartInstance = null;
let topProductsChartInstance = null;

export function renderAnalyticsCharts(analyticsData) {
  if (typeof Chart === 'undefined') return;

  // Chart configuration defaults
  Chart.defaults.color = '#94a3b8';
  Chart.defaults.font.family = 'Inter, sans-serif';

  // 1. Category Revenue & Distribution Chart (Doughnut)
  const catCanvas = document.getElementById('categoryDistributionChart');
  if (catCanvas) {
    if (categoryChartInstance) categoryChartInstance.destroy();
    
    const catData = analyticsData.category_distribution || [];
    const labels = catData.map(c => c.category);
    const counts = catData.map(c => c.count);

    categoryChartInstance = new Chart(catCanvas, {
      type: 'doughnut',
      data: {
        labels: labels,
        datasets: [{
          data: counts,
          backgroundColor: ['#6366f1', '#a855f7', '#ec4899', '#06b6d4', '#10b981', '#f59e0b'],
          borderColor: '#121526',
          borderWidth: 3
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: { position: 'bottom', labels: { boxWidth: 12, padding: 15 } }
        },
        cutout: '70%'
      }
    });
  }

  // 2. Top Best Selling Products Chart (Bar)
  const topCanvas = document.getElementById('topProductsChart');
  if (topCanvas) {
    if (topProductsChartInstance) topProductsChartInstance.destroy();
    
    const topData = analyticsData.top_products || [];
    const labels = topData.map(p => p.product_name.length > 20 ? p.product_name.substring(0, 18) + '...' : p.product_name);
    const qtys = topData.map(p => p.total_qty);

    topProductsChartInstance = new Chart(topCanvas, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [{
          label: 'Units Sold',
          data: qtys,
          backgroundColor: 'rgba(99, 102, 241, 0.75)',
          borderColor: '#6366f1',
          borderWidth: 1,
          borderRadius: 8
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: { display: false }
        },
        scales: {
          x: { grid: { display: false } },
          y: { grid: { color: 'rgba(255, 255, 255, 0.05)' }, beginAtZero: true }
        }
      }
    });
  }

  // 3. Revenue Overview Line Chart
  const revCanvas = document.getElementById('revenueTrendChart');
  if (revCanvas) {
    if (revenueChartInstance) revenueChartInstance.destroy();
    
    const sampleDates = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const sampleRevenues = [420, 680, 510, 890, 1200, 1450, 1100];

    revenueChartInstance = new Chart(revCanvas, {
      type: 'line',
      data: {
        labels: sampleDates,
        datasets: [{
          label: 'Weekly Sales ($)',
          data: sampleRevenues,
          borderColor: '#10b981',
          backgroundColor: 'rgba(16, 185, 129, 0.15)',
          fill: true,
          tension: 0.4,
          pointBackgroundColor: '#10b981',
          pointRadius: 4
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: { display: false }
        },
        scales: {
          x: { grid: { display: false } },
          y: { grid: { color: 'rgba(255, 255, 255, 0.05)' }, beginAtZero: true }
        }
      }
    });
  }
}
