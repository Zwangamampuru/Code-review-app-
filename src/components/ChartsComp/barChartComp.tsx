
import {Bar } from "react-chartjs-2";

function BarChartComp() {
    const data ={
        labels:['jan','Feb','Mar','Apr','May'],
        datasets : [
            {
                label:"sales for 2020(M)",
                data:[3,2,2,1,5],
    
            },
             {
                label:"sales for 2020(M)",
                data:[5,5,4,2,1],
            
    
            },

        ]
    }
    const options ={
        title:{
            display:true,
            text:'Line Chart'
        },
        scales : {
            yAxes:{
                ticks:{
                    min:0,
                    max:6,
                    stepSize:1
                }
            }
        }
    }
    return (
        <>
            
            <Bar  data={data} options={options}/>
        
        </>
   
    );
}

export default BarChartComp;
