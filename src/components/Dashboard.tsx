import { Chart as ChartJS, RadialLinearScale, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, PointElement, LineElement } from "chart.js";
import { Radar, Bar, Doughnut } from "react-chartjs-2";
import "bootstrap/dist/css/bootstrap.min.css";
import "../Style/Dashboard.css";
import CardCompoment from "./CardCompoment";
ChartJS.register(
  RadialLinearScale,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement
);

const colors = ["#DB66AE", "#8185D6", "#89D9DF", "#E08886"];
const tickColor = "#757681";
 interface CardData{
  topic :string,
  content:string,
  color:string
 }

export default function Dashboard() {
  //card 
  const cards:CardData[]= [
    {topic:'mmmjjj',content:'',color:'blue' },
     {topic:'bbbbb',content:'',color:'red' },
      {topic:'vvvvvv',content:'',color:'yellow' },
  ];
  // Radar Chart
  const radarData = {
    labels: ["Education", "Food", "Transport", "Drinks", "Other"],
    datasets: [
      {
        label: "2014",
        backgroundColor: colors[0],
        borderColor: colors[0],
        data: [51, 67, 90, 31, 16],
      },
      {
        label: "2015",
         backgroundColor: colors[1],
        borderColor: colors[1],
        data: [75, 44, 19, 22, 43],
      },
      {
        label: "2016",
        backgroundColor: colors[3],
        borderColor: colors[3],
        data: [7, 14, 29, 82, 33],
      },
    ],
  };

  const radarOptions = {
    scales: {
      r: {
        pointLabels: { color: tickColor },
        ticks: { display: false, stepSize: 25 },
      },
    },
    plugins: { legend: { position: "bottom" as const } },
  };

  // Bar Chart (horizontal in v2, but in v4 use indexAxis: "y")
  const barData = {
    labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun"],
    datasets: [
      {
        data: [27, 59, 68, 26, 79, 55],
        backgroundColor: colors[0],
      },
      {
        data: [136, 23, 44, 30, 79, 55],
        backgroundColor: colors[3],
      },
      {
        data: [88, 31, 87, 61, 77, 27],
        backgroundColor: colors[4],
      },
    ],
  };

  const barOptions = {
    indexAxis: "y" as const,
    responsive: true,
    plugins: { legend: { display: false } },
    scales: {
      x: { stacked: true, ticks: { color: tickColor } },
      y: { stacked: true, ticks: { color: tickColor } },
    },
  };

  // Doughnut Chart
  const doughnutData = {
    labels: ["Brazil", "India", "China"],
    datasets: [
      {
        data: [300, 50, 100],
        backgroundColor: [colors[0],colors[4],colors[3]],
      },
    ],
  };

  const doughnutOptions = {
    responsive: true,
    plugins: { legend: { position: "bottom" as const } },
  };

  return (
    <div className="container-fluid">
      <div className="row">
        {/* Sidebar */}
        <nav className="col-md-2 d-none d-md-block bg-light sidebar">
          <div className="sidebar-sticky">
            <ul className="nav flex-column">
              <li className="nav-item">
                <a className="nav-link " href="#">
                  Account
                </a>
              </li>
              <li className="nav-item">
                <a className="nav-link" href="#">
                  Home
                </a>
              </li>
              <li className="nav-item">
                <a className="nav-link active" href="#">
                  Dashboard
                </a>
              </li>
                 <li className="nav-item">
                <a className="nav-link " href="#">
                  Payment
                </a>
              </li>
            </ul>
          </div>
        </nav>

        {/* Main Content */}
        <main className="col-md-9 ml-sm-auto col-lg-10 px-4">
          <div className="row2">
              
               {
                cards.map((card,index)=>(
                  <CardCompoment key={index} title={card.topic} description ={card.content} color={card.color}/>
                ))
               }
              
          </div>
          <h2 className="mt-3">Charts Dashboard</h2>
          <div className="row">
            <div className="col-md-4">
              <h5>Radar Chart</h5>
              <Radar data={radarData} options={radarOptions} />
            </div>
            <div className="col-md-4">
              <h5>Bar Chart</h5>
              <Bar data={barData} options={barOptions} />
            </div>
            <div className="col-md-4">
              <h5>Doughnut Chart</h5>
              <Doughnut data={doughnutData} options={doughnutOptions} />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

