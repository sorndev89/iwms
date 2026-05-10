import { ref, watch, type Ref } from 'vue';

/**
 * Composable ສຳລັບການໜ່ວງເວລາ (Debounce)
 * ໃຊ້ສຳລັບການ Search ເພື່ອບໍ່ໃຫ້ API ຖືກຮ້ອງຂໍຖີ່ເກີນໄປເວລາພິມ
 */
export function useDebounce<T>(value: Ref<T>, delay = 500) {
    const debouncedValue = ref(value.value) as Ref<T>;
    let timeout: ReturnType<typeof setTimeout> | null = null;

    watch(value, (newValue) => {
        if (timeout) {
            clearTimeout(timeout);
        }
        timeout = setTimeout(() => {
            debouncedValue.value = newValue;
        }, delay);
    }, { immediate: true });

    return debouncedValue;
}
