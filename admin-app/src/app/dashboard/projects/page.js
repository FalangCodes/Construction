"use client";
import React,{ useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { fetchDashboardProjects } from "@/lib/api/projects";
import { fetchFinanceRecords } from "@/lib/api/finance";
import { Bar, Line , Pie } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  LineElement,
  PointElement,
  ArcElement,
} from "chart.js";
import styles from "./Projects.module.css";

// Register the necessary components for Chart.js
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

const useIsMobile = (breakpoint = 768) => {
    const [isMobile, setIsMobile] = useState(false);

    useEffect(() => {
        const handleResize = () => {
            setIsMobile(window.innerWidth < breakpoint);
        };

        handleResize();

        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, [breakpoint]);
    return isMobile;
};

export default function ProjectsDashboard() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [financialRecords, setFinancialRecords] = useState([]);
  const [expandedProjects, setExpandedProjects] = useState({});
  const [selectedMonth, setSelectedMonth] = useState(null);
  const [showMonthModal, setShowMonthModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const router = useRouter();
  const isMobile = useIsMobile();

  const toggleProjectAnalytics = (projectId) => {
    setExpandedProjects(prev => ({
      ...prev,
      [projectId]: !prev[projectId]
    }));
  };

  const handleSearch = () => {
    console.log("Searching for:", searchQuery);
  };

  const handleMonthClick = (monthLabel, projectId) => {
    setSelectedMonth({ month: monthLabel, projectId: projectId });
    setShowMonthModal(true);
  };

  const closeMonthModal = () => {
    setShowMonthModal(false);
    setSelectedMonth(null);
  };

  useEffect(() => {
    const loadProjects = async () => {
      try {
        const data = await fetchDashboardProjects();
        setProjects(data);
      } catch (err) {
        setError("Could not load projects. Please try again later.");
      } finally {
        setLoading(false);
      }
    };
    loadProjects();
  }, []);

  useEffect(() => {
    const loadFinancialRecords = async () => {
      try {
        const data = await fetchFinanceRecords();
        setFinancialRecords(data);
      } catch (err) {
        console.error("Error loading financial records:", err);
      }
    };
    loadFinancialRecords();
  }, []);

  if (loading) {
    return (
      <div
        className="d-flex flex-column align-items-center justify-content-center"
        style={{ height: "80vh" }}
      >
        <div
          className="spinner-border text-primary mb-3"
          role="status"
          style={{ width: "4rem", height: "4rem" }}
        >
          <span className="visually-hidden">Loading...</span>
        </div>
        <i
          className="bi bi-bar-chart-line text-primary"
          style={{ fontSize: "2rem" }}
        ></i>
        <p className="mt-2 fw-bold">Constructing Projects...</p>
      </div>
    );
  }

  if (error) {
    return <div className={styles.error}>{error}</div>;
  }

  const chartOptions = {
    indexAxis: isMobile ? 'y' : 'x', 
    responsive: true,
    maintainAspectRatio: false, 
    plugins: {
      legend: { position: "top" },
      title: { display: true, text: "Project Financials: Budget vs. Spending" },
    },
    scales: {
      y: {},
    },
  };

  return (
    <div className={`${styles.dashboardContainer} container`}>
      <div className={styles.dashboardHeader}>
        <h1>Projects Dashboard</h1>
        <div className={styles.searchContainer}>
          <input
            type="text"
            placeholder="Search Project"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyPress={(e) => {
              if (e.key === 'Enter') {
                handleSearch();
              }
            }}
            className={styles.searchInput}
          />
          <button 
            onClick={handleSearch}
            className={styles.searchButton}
          >
            Search
          </button>
        </div>
      </div>

      <div className={styles.projectsList}>
        {(() => {
          const filteredProjects = projects.filter(project => 
            project.project_name.toLowerCase().includes(searchQuery.toLowerCase())
          );

          if (filteredProjects.length === 0) {
            return (
              <div className={styles.noResults}>
                <i className="bi bi-search" style={{ fontSize: '3rem', color: '#999' }}></i>
                <h3>No projects found</h3>
                <p>Try searching with a different project name</p>
                {searchQuery && (
                  <button 
                    onClick={() => setSearchQuery("")}
                    className={styles.clearSearchButton}
                  >
                    Clear Search
                  </button>
                )}
              </div>
            );
          }

          return filteredProjects.map((project) => {
            const spendingPercentage =
              project.budget > 0
                ? (project.total_spending / project.budget) * 100
                : 0;
            
            const isExpanded = expandedProjects[project.project_name];

            return (
              <div key={project.project_name} className={styles.projectCard}>
                <div className={`${styles.tableContainer} table-responsive shadow-sm rounded-4`}>
                  <table className={styles.projectsTable}>
                    <thead>
                      <tr>
                        <th>Project ID</th>
                        <th>Manager</th>
                        <th>Location</th>
                        <th>Workflows</th>
                        <th>Budget</th>
                        <th>Spending</th>
                        <th>Financial Health</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td data-label="Project ID">
                          <strong>{project.project_name}</strong>
                        </td>
                        <td data-label="Manager">{project.manager_name}</td>
                        <td data-label="Location">{project.location}</td>
                        <td data-label="Workflows">{project.workflow_count}</td>
                        <td data-label="Budget">
                          R {new Intl.NumberFormat().format(project.budget)}
                        </td>
                        <td data-label="Spending">
                          R {new Intl.NumberFormat().format(project.total_spending)}
                        </td>
                        <td data-label="Financial Health">
                          <div className={styles.progressBarContainer}>
                            <div
                              className={styles.progressBar}
                              style={{
                                width: `${Math.min(spendingPercentage, 100)}%`,
                                backgroundColor:
                                  spendingPercentage > 100
                                    ? "#e74c3c"
                                    : spendingPercentage > 85
                                    ? "#f39c12"
                                    : "#2ecc71",
                              }}
                            ></div>
                          </div>
                          <span>{spendingPercentage.toFixed(1)}%</span>
                        </td>
                      </tr>
                      
                      <tr>
                        <td colSpan="7" className={styles.toggleButtonCell}>
                          <button
                            onClick={() => toggleProjectAnalytics(project.project_name)}
                            className={styles.toggleButton}
                          >
                            {isExpanded ? '▲ Hide Analytics' : '▼ Click here to View Analytics'}
                          </button>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {isExpanded && (
                  <div className={styles.projectChartsSection}>
                    <h3 className={styles.projectChartsTitle}>
                      {project.project_name} - Detailed Analytics
                    </h3>
                    
                    <div className={styles.chartsWrapper}>
                      {/* Bar Chart */}
                      <div className={styles.chartContainer}>
                        <Bar 
                          data={{
                            labels: [project.project_name],
                            datasets: [
                              {
                                label: "Budget",
                                data: [project.budget],
                                backgroundColor: "rgba(54, 162, 235, 0.6)",
                                borderColor: "rgba(54, 162, 235, 1)",
                                borderWidth: 1,
                              },
                              {
                                label: "Total Spending",
                                data: [project.total_spending],
                                backgroundColor: "rgba(255, 99, 132, 0.6)",
                                borderColor: "rgba(255, 99, 132, 1)",
                                borderWidth: 1,
                              },
                            ],
                          }} 
                          options={chartOptions} 
                        />
                      </div>

                      {/* Pie Chart */}
                      <div className={styles.chartContainer}>
                        <Pie 
                          data={(() => {
                            const projectFinancials = financialRecords.filter(
                              record => record.project_name === project.project_name
                            );

                            const categoryTotals = {
                              diesel: 0,
                              maintenance: 0,
                              creditor: 0,
                            };

                            projectFinancials.forEach((record) => {
                              const amount = parseFloat(record.amount || 0);
                              
                              if (record.category === 'diesel') {
                                categoryTotals.diesel += amount;
                              } else if (record.category === 'maintenance') {
                                categoryTotals.maintenance += amount;
                              } else if (record.category === 'creditor') {
                                categoryTotals.creditor += amount;
                              }
                            });

                            return {
                              labels: ['Diesel', 'Maintenance', 'Creditor'],
                              datasets: [
                                {
                                  label: 'Spending by Category',
                                  data: [
                                    categoryTotals.diesel,
                                    categoryTotals.maintenance,
                                    categoryTotals.creditor,
                                  ],
                                  backgroundColor: [
                                    'rgba(255, 206, 86, 0.6)',
                                    'rgba(75, 192, 192, 0.6)',
                                    'rgba(153, 102, 255, 0.6)',
                                  ],
                                  borderColor: [
                                    'rgba(255, 206, 86, 1)',
                                    'rgba(75, 192, 192, 1)',
                                    'rgba(153, 102, 255, 1)',
                                  ],
                                  borderWidth: 1,
                                },
                              ],
                            };
                          })()} 
                          options={{
                            responsive: true,
                            maintainAspectRatio: false,
                            plugins: {
                              legend: { 
                                position: "top",
                              },
                              title: { 
                                display: true, 
                                text: `${project.project_name} - Financial Breakdown`
                              },
                              tooltip: {
                                callbacks: {
                                  label: function(context) {
                                    const label = context.label || '';
                                    const value = context.parsed || 0;
                                    const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                    const percentage = total > 0 ? ((value / total) * 100).toFixed(1) : 0;
                                    return `${label}: R ${new Intl.NumberFormat().format(value)} (${percentage}%)`;
                                  }
                                }
                              }
                            },
                          }}
                        />
                      </div>
                    </div>

                    {/* FULL WIDTH LINE CHART - MOVED BELOW */}
                    <div className={styles.fullWidthChartContainer}>
                      <Line 
                        data={(() => {
                          const projectFinancials = financialRecords.filter(
                            record => record.project_name === project.project_name
                          );

                          const monthlyData = {};
                          
                          projectFinancials.forEach((record) => {
                            const date = new Date(record.date);
                            const monthYear = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
                            
                            if (!monthlyData[monthYear]) {
                              monthlyData[monthYear] = {
                                diesel: 0,
                                maintenance: 0,
                                creditor: 0,
                              };
                            }
                            
                            const amount = parseFloat(record.amount || 0);
                            
                            if (record.category === 'diesel') {
                              monthlyData[monthYear].diesel += amount;
                            } else if (record.category === 'maintenance') {
                              monthlyData[monthYear].maintenance += amount;
                            } else if (record.category === 'creditor') {
                              monthlyData[monthYear].creditor += amount;
                            }
                          });

                          const sortedMonths = Object.keys(monthlyData).sort((a, b) => {
                            return new Date(a) - new Date(b);
                          });

                          const dieselData = sortedMonths.map(month => monthlyData[month].diesel);
                          const maintenanceData = sortedMonths.map(month => monthlyData[month].maintenance);
                          const creditorData = sortedMonths.map(month => monthlyData[month].creditor);
                          const budgetThreshold = sortedMonths.map(() => project.budget);

                          return {
                            labels: sortedMonths.length > 0 ? sortedMonths : ['No Data'],
                            datasets: [
                              {
                                label: "Diesel",
                                data: dieselData,
                                borderColor: "rgba(255, 206, 86, 1)",
                                backgroundColor: "rgba(255, 206, 86, 0.2)",
                                tension: 0.4,
                                fill: false,
                              },
                              {
                                label: "Maintenance",
                                data: maintenanceData,
                                borderColor: "rgba(75, 192, 192, 1)",
                                backgroundColor: "rgba(75, 192, 192, 0.2)",
                                tension: 0.4,
                                fill: false,
                              },
                              {
                                label: "Creditor",
                                data: creditorData,
                                borderColor: "rgba(153, 102, 255, 1)",
                                backgroundColor: "rgba(153, 102, 255, 0.2)",
                                tension: 0.4,
                                fill: false,
                              },
                              {
                                label: "Budget Threshold",
                                data: budgetThreshold,
                                borderColor: "rgba(231, 76, 60, 1)",
                                backgroundColor: "rgba(231, 76, 60, 0.1)",
                                borderWidth: 2,
                                borderDash: [10, 5],
                                tension: 0,
                                fill: false,
                                pointRadius: 0,
                              },
                            ],
                          };
                        })()} 
                        options={{
                          responsive: true,
                          maintainAspectRatio: false,
                          interaction: {
                            mode: 'index',
                            intersect: false,
                          },
                          onClick: (event, elements, chart) => {
                            if (elements && elements.length > 0) {
                              const index = elements[0].index;
                              const monthLabel = chart.data.labels[index];
                              handleMonthClick(monthLabel, project.project_name);
                            }
                          },
                          plugins: {
                            legend: { 
                              position: "top",
                            },
                            title: { 
                              display: true, 
                              text: `${project.project_name} - Spending Trends Over Time`
                            },
                            tooltip: {
                              callbacks: {
                                title: function(context) {
                                  return context[0].label;
                                },
                                label: function(context) {
                                  const label = context.dataset.label || '';
                                  const value = context.parsed.y || 0;
                                  
                                  if (label === 'Budget Threshold') {
                                    return `${label}: R ${new Intl.NumberFormat().format(value)}`;
                                  }
                                  
                                  return `${label}: R ${new Intl.NumberFormat().format(value)}`;
                                },
                              }
                            }
                          },
                          scales: {
                            y: {
                              beginAtZero: true,
                              title: {
                                display: true,
                                text: 'Amount (Rand)'
                              },
                              ticks: {
                                callback: function(value) {
                                  return 'R ' + new Intl.NumberFormat().format(value);
                                }
                              }
                            },
                            x: {
                              title: {
                                display: true,
                                text: 'Month (Click buttons below for daily view)'
                              }
                            }
                          },
                        }}
                      />
                      
                      {/* MONTH BUTTONS */}
                      <div className={styles.monthSelectionSection}>
                        <div className={styles.monthButtonsContainer}>
                          {(() => {
                            const projectFinancials = financialRecords.filter(
                              record => record.project_name === project.project_name
                            );

                            const monthlyData = {};
                            
                            projectFinancials.forEach((record) => {
                              const date = new Date(record.date);
                              const monthYear = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
                              
                              if (!monthlyData[monthYear]) {
                                monthlyData[monthYear] = true;
                              }
                            });

                            const sortedMonths = Object.keys(monthlyData).sort((a, b) => {
                              return new Date(a) - new Date(b);
                            });

                            if (sortedMonths.length === 0) {
                              return <p style={{ margin: 0, color: '#999', fontStyle: 'italic' }}>No months available</p>;
                            }

                            return sortedMonths.map((month) => (
                              <button
                                key={month}
                                className={`${styles.monthButton} ${
                                  selectedMonth?.month === month && selectedMonth?.projectId === project.project_name
                                    ? styles.monthButtonActive
                                    : ''
                                }`}
                                onClick={() => handleMonthClick(month, project.project_name)}
                              >
                                {month}
                              </button>
                            ));
                          })()}
                        </div>
                      </div>
                    </div>

                    {/* Daily Breakdown Chart (4th chart) */}
                    {selectedMonth && selectedMonth.projectId === project.project_name && (
                      <div className={styles.fullWidthChartContainer}>
                        <div className={styles.dailyChartHeader}>
                          <h4>{selectedMonth.month} - Daily Transaction Trends</h4>
                          <button 
                            className={styles.closeButton}
                            onClick={() => {
                              setSelectedMonth(null);
                              setShowMonthModal(false);
                            }}
                          >
                            ✕ Close
                          </button>
                        </div>
                        <Line 
                          data={(() => {
                            const projectFinancials = financialRecords.filter(
                              record => record.project_name === project.project_name
                            );

                            const selectedDate = new Date(selectedMonth.month);
                            const selectedMonthNum = selectedDate.getMonth();
                            const selectedYear = selectedDate.getFullYear();

                            const monthRecords = projectFinancials.filter(record => {
                              const recordDate = new Date(record.date);
                              return recordDate.getMonth() === selectedMonthNum && 
                                     recordDate.getFullYear() === selectedYear;
                            });

                            const dailyData = {};
                            
                            monthRecords.forEach((record) => {
                              const date = new Date(record.date);
                              const dayLabel = date.toLocaleDateString('en-US', { 
                                month: 'short', 
                                day: 'numeric',
                              });
                              
                              if (!dailyData[dayLabel]) {
                                dailyData[dayLabel] = {
                                  diesel: 0,
                                  maintenance: 0,
                                  creditor: 0,
                                  date: date,
                                };
                              }
                              
                              const amount = parseFloat(record.amount || 0);
                              
                              if (record.category === 'diesel') {
                                dailyData[dayLabel].diesel += amount;
                              } else if (record.category === 'maintenance') {
                                dailyData[dayLabel].maintenance += amount;
                              } else if (record.category === 'creditor') {
                                dailyData[dayLabel].creditor += amount;
                              }
                            });

                            const sortedDays = Object.keys(dailyData).sort((a, b) => {
                              return dailyData[a].date - dailyData[b].date;
                            });

                            const dieselData = sortedDays.map(day => dailyData[day].diesel);
                            const maintenanceData = sortedDays.map(day => dailyData[day].maintenance);
                            const creditorData = sortedDays.map(day => dailyData[day].creditor);
                            const budgetThreshold = sortedDays.map(() => project.budget);

                            return {
                              labels: sortedDays.length > 0 ? sortedDays : ['No Data'],
                              datasets: [
                                {
                                  label: "Diesel",
                                  data: dieselData,
                                  borderColor: "rgba(255, 206, 86, 1)",
                                  backgroundColor: "rgba(255, 206, 86, 0.2)",
                                  tension: 0.4,
                                  fill: false,
                                },
                                {
                                  label: "Maintenance",
                                  data: maintenanceData,
                                  borderColor: "rgba(75, 192, 192, 1)",
                                  backgroundColor: "rgba(75, 192, 192, 0.2)",
                                  tension: 0.4,
                                  fill: false,
                                },
                                {
                                  label: "Creditor",
                                  data: creditorData,
                                  borderColor: "rgba(153, 102, 255, 1)",
                                  backgroundColor: "rgba(153, 102, 255, 0.2)",
                                  tension: 0.4,
                                  fill: false,
                                },
                                {
                                  label: "Budget Threshold",
                                  data: budgetThreshold,
                                  borderColor: "rgba(231, 76, 60, 1)",
                                  backgroundColor: "rgba(231, 76, 60, 0.1)",
                                  borderWidth: 2,
                                  borderDash: [10, 5],
                                  tension: 0,
                                  fill: false,
                                  pointRadius: 0,
                                },
                              ],
                            };
                          })()} 
                          options={{
                            responsive: true,
                            maintainAspectRatio: false,
                            interaction: {
                              mode: 'index',
                              intersect: false,
                            },
                            plugins: {
                              legend: { 
                                position: "top",
                              },
                              title: { 
                                display: true, 
                                text: `Daily Breakdown - ${selectedMonth.month}`
                              },
                              tooltip: {
                                callbacks: {
                                  title: function(context) {
                                    return context[0].label;
                                  },
                                  label: function(context) {
                                    const label = context.dataset.label || '';
                                    const value = context.parsed.y || 0;
                                    return `${label}: R ${new Intl.NumberFormat().format(value)}`;
                                  },
                                }
                              }
                            },
                            scales: {
                              y: {
                                beginAtZero: true,
                                title: {
                                  display: true,
                                  text: 'Amount (Rand)'
                                },
                                ticks: {
                                  callback: function(value) {
                                    return 'R ' + new Intl.NumberFormat().format(value);
                                  }
                                }
                              },
                              x: {
                                title: {
                                  display: true,
                                  text: 'Date'
                                },
                                ticks: {
                                  maxRotation: 45,
                                  minRotation: 45,
                                  autoSkip: true,
                                  maxTicksLimit: 10,
                                  font: {
                                    size: 11,
                                    weight: 'bold'
                                  }
                                }
                              }
                            },
                          }}
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          });
        })()}
      </div>
    </div>
  );
}