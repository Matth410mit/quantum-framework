<template>
    <Dialog :title="'Edit ' + name + ' Roadmap'"
    button-label="Advanced options" ref="dialog" @save="save" @cancel="cancel" @reset="reset"
        classes="max-w-7xl" @openModal="reset">
        <template v-slot:button="{ openModal }">
            <slot :openModal="openModal" />
        </template>

        <template #reference>
            <ReferenceDialog title="References" classes="max-w-lg">
                        <template #content>
                            <HardwareReferences />
                        </template>
                    </ReferenceDialog>
        </template>


        <template #content>

            <div class="flex items-start justify-between gap-4">
                <div class=" flex-[0.5] flex-col gap-4">
                    <div class="w-full mb-4">
                        <RoadmapDisclaimer class="mb-2" />
                        <p class="text-xs text-justify text-gray-600 ">Adjust the values within the roadmap or incorporate
                            additional data points as needed. Interpolation will be used to address any gaps between
                            existing milestones on the roadmap. By default, beyond the last point the roadmap keeps the
                            growth of its last step (the same yearly factor for exponential, the same qubits a year for
                            linear), as in the published calculator. The fit options use a line through all of the
                            points instead.</p>
                            

                    </div>
                    <div class="my-2 w-full">
                        <label class="text-xs text-gray-600" for="extrapolationType">Extrapolation Type</label>
                        <select v-model="extrapolationType" class="w-full p-1 ring-1 ring-slate-200">
                            <option value="exponential">Exponential (continues the last step)</option>
                            <option value="linear">Linear (continues the last step)</option>
                            <option value="fit">Fit to all points (log-linear regression)</option>
                            <option value="fit-weighted">Fit to all points, recent points weighted more (half every {{ FIT_HALF_LIFE }} years)</option>
                            <option v-if="historicalOption" :value="historicalOption.value">{{ historicalOption.label }}</option>
                        </select>
                        <p v-if="technology && !historicalOption" class="text-xs text-gray-500 mt-1">
                            No historical trend for {{ technologyLabel(technology).toLowerCase() }} hardware yet.
                        </p>
                    </div>
                    <div class="my-2 w-full">
                        <label class="text-xs text-gray-600" for="extrapolationType">Roadmap Unit</label>
                        <select v-model="roadmapUnit" class="w-full p-1 ring-1 ring-slate-200">
                            <option value="physical">Physical Qubits</option>
                            <option value="logical">Logical Qubits</option>
                        </select>
                    </div>
                    <label class="text-xs  text-gray-600" for="roadmap">Roadmap</label>
                    <table class=" text-sm  w-full border-collapse border-spacing-2 border border-slate-500">
                        <thead class="border rounded-xl">
                            <tr class="text-gray-700">
                                <th class="border border-slate-200 p-1">Year</th>
                                <th class="border border-slate-200 p-1">{{ roadmapUnit === 'logical' ? 'Logical' : 'Physical' }} qubits</th>
                                <th class="border border-slate-200 p-1">Type</th>
                                <th class="border border-slate-200 p-1"></th>
                            </tr>
                        </thead>
                        <tbody class="">
                            <tr v-for="(roadmap, index) in roadmapData" :key="index">
                                <td class="border border-slate-200 p-1">
                                    <input class="p-0.5 ring-1 ring-slate-200 " type="number" v-model="roadmap.year" />
                                </td>
                                <td class="border border-slate-200 p-1">
                                    <input class="p-0.5 ring-1 ring-slate-200 " type="number" v-model="roadmap.qubits" />
                                </td>
                                <td class="border border-slate-200 p-1">
                                    <select class="p-0.5 ring-1 ring-slate-200 text-xs" v-model="roadmap.type">
                                        <option value="projected">Projected</option>
                                        <option value="demonstrated">Demonstrated</option>
                                    </select>
                                </td>
                                <td class="border border-slate-200 p-1">
                                    <button class="text-sm text-red-900 hover:text-red-500 transition-all"
                                        @click="roadmapData.splice(index, 1)">
                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"
                                            stroke-width="1.5" stroke="currentColor" class="w-4 h-4">
                                            <path stroke-linecap="round" stroke-linejoin="round"
                                                d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                                        </svg>
                                    </button>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                    <button @click="roadmapData.push({ year: '', qubits: '', type: 'projected' })"
                        class="m-2 mx-auto bg-blue-900 flex text-xs items-center hover:bg-blue-500 text-white transition-all rounded-full p-1 px-2">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5"
                            stroke="currentColor" class="w-4 h-4">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                        </svg> Add

                    </button>
                    
                    <div class="mt-4 pt-4 border-t border-slate-200 w-full">
                        <label class="text-xs text-gray-600 block mb-2">Import / Export</label>
                        <RoadmapImportExport :currentRoadmaps="currentRoadmaps" @import-success="e => emit('import-success', e)" />
                    </div>
                </div>
                <div class="flex-1">
                    <QubitsRoadmap :data="dataToGraph"
                    :extrapolationType="extrapolationType"
                    :dataPointTypes="dataPointTypesMap"
                    :roadmapUnit="roadmapUnit"
                    />
                </div>

            </div>

        </template>
    </Dialog>
</template>

<script setup>
import Dialog from './Dialog.vue';
import { computed, onMounted, ref, watch } from 'vue';
import QubitsRoadmap from './QubitsRoadmap.vue';
import ReferenceDialog from './ReferenceDialog.vue';
import HardwareReferences from './HardwareReferences.vue';
import RoadmapImportExport from './RoadmapImportExport.vue';
import { technologyLabel } from '../store/technology';
import RoadmapDisclaimer from './RoadmapDisclaimer.vue';
import { FIT_HALF_LIFE } from '../store/roadmapProjection';
import { historicalQubitGrowth, historicalFit, historicalExtrapolationType, technologyOfExtrapolation } from '../store/historicalBaseline';

const dialog = ref(null);
const roadmapData = ref(null);
const props = defineProps({
    name: String,
    roadmap: Object,
    extrapolationType: String,
    roadmapUnit: String,
    // Technology key (technology.js), for the optional historical trend.
    technology: String,
    currentRoadmaps: Array,
    dataPointTypes: {
        type: Object,
        default: () => ({})
    }
});

const dataToGraph = ref([])
const dataPointTypesMap = ref({})
// Older saved models may say 'damped', which no longer exists.
// A historical type is kept only if it matches this hardware's technology.
function initialExtrapolation() {
    if (['linear', 'fit', 'fit-weighted'].includes(props.extrapolationType)) return props.extrapolationType;
    const tech = technologyOfExtrapolation(props.extrapolationType);
    if (tech && tech === props.technology) return props.extrapolationType;
    return 'exponential';
}
const extrapolationType = ref(initialExtrapolation());

// "Historical trend" option: growth of built machines of this technology.
const historicalOption = computed(() => {
    const growth = props.technology ? historicalQubitGrowth(props.technology) : null;
    if (growth == null) return null;
    const fit = historicalFit(props.technology, 'qubits');
    return {
        value: historicalExtrapolationType(props.technology),
        label: `Historical ${technologyLabel(props.technology).toLowerCase()} trend (${growth.toFixed(2)}x a year, built machines ${fit.years[0]} to ${fit.years[1]})`,
    };
});
const roadmapUnit = ref(props.roadmapUnit);

watch(roadmapData, (newVal) => {
    const valid = newVal.filter(roadmap => roadmap.year && roadmap.qubits);
    dataToGraph.value = Object.fromEntries(valid.map(roadmap => ([Number(roadmap.year), roadmap.qubits])))
    // Build year to type map for the chart
    dataPointTypesMap.value = Object.fromEntries(valid.map(roadmap => ([Number(roadmap.year), roadmap.type || 'projected'])))
}, { deep: true })

function reset() {
    extrapolationType.value = initialExtrapolation();
    roadmapUnit.value = props.roadmapUnit;
    const types = props.dataPointTypes || {};
    roadmapData.value = Object.entries(props.roadmap).map(([key, value]) => {
        return {
            year: key,
            qubits: value,
            type: types[Number(key)] || types[key] || 'projected'
        }
    });
}

// Automatically switches the qubit values based on PLQR (This implementation is buggy with how this component appears twice in Form.vue).
// Additionally, users might interpret the converted roadmap to symbolize the same thing as the original roadmap, but because this conversion does not account
// for PLQR-change over time, it does not. 
// watch(() => roadmapUnit.value, (newVal) => {
//     roadmapData.value = roadmapData.value.map(roadmap => {
//         return {
//             year: roadmap.year,
//             qubits: roadmap.qubits * (newVal === 'physical' ? props.physicalLogicalQubitsRatio : 1/(props.physicalLogicalQubitsRatio))
//         }
//     })
// })
   

function save() {
    const sorted = roadmapData.value.slice().sort((a, b) => a.year - b.year);
    const newRoadmap = {};
    const newDataPointTypes = {};
    for (const curr of sorted) {
        if (curr.year && curr.qubits) {
            newRoadmap[curr.year] = curr.qubits;
            newDataPointTypes[curr.year] = curr.type || 'projected';
        }
    }

    emit("updateRoadmap", {
        roadmap: newRoadmap,
        extrapolationType: extrapolationType.value,
        roadmapUnit: roadmapUnit.value,
        dataPointTypes: newDataPointTypes,
    });
    dialog.value.closeModal();
}

function cancel() {
    dialog.value.closeModal();
}

const emit = defineEmits(['updateRoadmap', 'import-success'])

</script>
