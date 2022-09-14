import React from "react"

const LoadImages: React.FC = () => {
    return (
        <div>
            <img id="namek_ssj_goku" src="./sprites/namek_ssj_goku_standing.png" style={{display: "none"}} alt={"sprite"}/>
            <img id="background_namek" src="./sprites/backgrounds/namek.png" style={{display: "none"}} alt={"sprite"}/>
            <img id="small_ki_blast" src="./sprites/ki_blasts/small_ki_blast.png" style={{display: "none"}} alt={"sprite"}/>
            <img id="medium_ki_blast" src="./sprites/ki_blasts/medium_ki_blast.png" style={{display: "none"}} alt={"sprite"}/>
            <img id="large_ki_blast" src="./sprites/ki_blasts/large_ki_blast.png" style={{display: "none"}} alt={"sprite"}/>
            <img id="blue_health_bar" src="./sprites/bars/blue_health_bar.png" style={{display: "block"}} alt={"sprite"}/>
            <img id="green_health_bar" src="./sprites/bars/green_health_bar.png" style={{display: "block"}} alt={"sprite"}/>
            <img id="yellow_health_bar" src="./sprites/bars/yellow_health_bar.png" style={{display: "block"}} alt={"sprite"}/>
            <img id="orange_health_bar" src="./sprites/bars/orange_health_bar.png" style={{display: "block"}} alt={"sprite"}/>
            <img id="red_health_bar" src="./sprites/bars/red_health_bar.png" style={{display: "block"}} alt={"sprite"}/>
            <img id="gray_health_bar" src="./sprites/bars/gray_health_bar.png" style={{display: "block"}} alt={"sprite"}/>

            <img id="blue_charging_bar" src="./sprites/bars/blue_charging_bar.png" style={{display: "block"}} alt={"sprite"}/>
            <img id="orange_charging_bar" src="./sprites/bars/orange_charging_bar.png" style={{display: "block"}} alt={"sprite"}/>

            <img id="green_charging_aura" src="./sprites/auras/green_aura.png" style={{display: "block"}} alt={"sprite"}/>
        </div>
    )
}

export default LoadImages;
