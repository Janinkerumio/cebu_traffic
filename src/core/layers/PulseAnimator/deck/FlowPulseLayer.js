import { PathLayer } from '@deck.gl/layers'

// These names must match in the shader, uniformTypes and setProps below.
const UNIFORMS = `
layout(std140) uniform pulseUniforms {
  float currentTime;
  float trailLength;
} pulse;
`

// A deck.gl path layer that lights up only where a pulse is right now, with a fading
// trail. Each point on a path has the time, in seconds, when the pulse reaches it.
export class FlowPulseLayer extends PathLayer {
  static layerName = 'FlowPulseLayer'

  static defaultProps = {
    currentTime: 0,
    trailLength: 1,
    getTimestamps: { type: 'accessor', value: ({ timestamps }) => timestamps },
  }

  getShaders() {
    const shaders = super.getShaders()
    return {
      ...shaders,
      modules: [
        ...shaders.modules,
        {
          name: 'pulse',
          vs: UNIFORMS,
          fs: UNIFORMS,
          uniformTypes: { currentTime: 'f32', trailLength: 'f32' },
        },
      ],
      inject: {
        'vs:#decl': `
          in float instanceTimestamps;
          in float instanceNextTimestamps;
          out float vTime;
        `,
        'vs:#main-end': `
          vTime = mix(instanceTimestamps, instanceNextTimestamps, vPathPosition.y / vPathLength);
        `,
        'fs:#decl': 'in float vTime;',
        'fs:DECKGL_FILTER_COLOR': `
          float age = (pulse.currentTime - vTime) / pulse.trailLength;
          if (age < 0.0 || age > 1.0) discard;
          color.a *= 1.0 - age;
        `,
      },
    }
  }

  initializeState() {
    super.initializeState()
    this.getAttributeManager().addInstanced({
      timestamps: {
        size: 1,
        accessor: 'getTimestamps',
        shaderAttributes: {
          instanceTimestamps: { vertexOffset: 0 },
          instanceNextTimestamps: { vertexOffset: 1 },
        },
      },
    })
  }

  draw(params) {
    const { currentTime, trailLength } = this.props
    this.state.model.shaderInputs.setProps({ pulse: { currentTime, trailLength } })
    super.draw(params)
  }
}
