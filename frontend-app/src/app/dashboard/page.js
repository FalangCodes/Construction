import DashboardOverview from "./DashboardOverview";
import "./Dashboard.css";

export default function DashboardPage() {
  return (
   <div>
    <div className="dashboard">
      <h1 className='fw-bold' style={{ marginLeft: "50px"}}>Dashboard</h1>  
      <DashboardOverview />
    </div>     
    </div>
  );
}
