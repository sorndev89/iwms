declare module 'vue-cleave-component' {
  import { DefineComponent } from 'vue'
  const Cleave: DefineComponent<{
    modelValue?: any
    options?: any
    placeholder?: string
    readonly?: boolean
    disabled?: boolean
  }, {}, any>
  export default Cleave
}
