import { Doughnut } from "react-chartjs-2";
function DonutChart() {
        const data ={
        labels:['jan','Feb','Mar','Apr','May'],
        datasets : [
            {
                label:"sales for 2020(M)",
                data:[3,2,2,1,5],
                backgroundColor :['black','red']
            },
             {
                label:"sales for 2020(M)",
                data:[5,5,4,2,1],
                backgroundColor :['black','red']
    
            },

        ]
    }
    const options ={
        title:{
            display:true,
            text:'Doughnut Chart'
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
            <h1> doughnut chart</h1>
            <Doughnut data={data} options={options}></Doughnut>
        </>
    );
}

export default DonutChart;