import { Component } from "react"

/** Tek bir yüzey çizilemezse duvar, mercek ve düzenleyici ayakta kalır; yerinde paletin rengi durur */
export class Safe extends Component {
  state = { bad: false }
  static getDerivedStateFromError() { return { bad: true } }
  render() { return this.state.bad ? <i style={{ display: "block", width: "100%", aspectRatio: this.props.ratio, height: this.props.ratio ? undefined : "100%", background: this.props.tone }} /> : this.props.children }
}
