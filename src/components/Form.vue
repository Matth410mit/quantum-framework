<script setup>
import Multiselect from 'vue-multiselect'
import HardwareSlowdownAdvanced from './HardwareSlowdownAdvanced.vue';
import { useModelsStore } from '../store/models';
import { useHardwaresStore } from '../store/hardwares';
import { Switch } from '@headlessui/vue'
import MappingPreview from './MappingPreview.vue'

import { onMounted, ref, watch, computed } from 'vue';
import EditRoadmap from './EditRoadmap.vue';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import ReferenceDialog from './ReferenceDialog.vue';
import HardwareReferences from './HardwareReferences.vue';
import ProblemReferences from './ProblemReferences.vue';
import ProblemRuntimeAdvanced from './ProblemRuntimeAdvanced.vue';
import * as math from 'mathjs';
import * as utils from '../store/utils';
import ProblemBrowser from './ProblemBrowser.vue';
import ProblemPicker from './ProblemPicker.vue';
import {
    findProblem, hasValidFormulas,
    getAlgorithmOptions, getDefaultAlgorithm,
    isModifiedFromDefaults, qubitsNeededFor, algorithmCredit,
} from '../store/problemCatalog';
import { hardwareToRoadmap, roadmapToQubitSeries } from '../store/roadmapSchema.js';
import { applyHardwareToModel, hardwareFieldsOf, sameHardwareFields } from '../store/urlState';
import { technologyFromModality, hardwareTechnology, technologyLabel } from '../store/technology';
import { pointType } from '../store/roadmapNotation';
import { historicalErrorRateChange, historicalFit } from '../store/historicalBaseline';
import { costFactorFunction, isComputedCostFactor } from '../store/qea';
import { qecSettings, ratioForYear } from '../store/qecRatio';

const currentYear = new Date().getFullYear();


const models = useModelsStore();
const hardwaresStore = useHardwaresStore();

const props = defineProps({
    modelId: Number
});

const selectedClassicalAlgorithm = ref(null);

const selectedQuantumAlgorithm = ref(null);

// Recommended algorithm first, then the rest from newest to oldest.
const availableClassicalAlgorithms = computed(() => getAlgorithmOptions(selectedProblem.value, 'classical'));
const availableQuantumAlgorithms = computed(() => getAlgorithmOptions(selectedProblem.value, 'quantum'));

function formatQubitCount(value) {
    if (value <= 0) return '0';
    return utils.toBase10HTML(Math.log10(value));
}

function safeRenderKaTeX(input) {
    try {
        const expression = math.parse(input).toTex();
        return katex.renderToString(expression, { throwOnError: false });
    } catch {
        return `<code>${input || ''}</code>`;
    }
}


// The selected problem's recommended algorithms and their papers.
const defaultReferences = computed(() => ['classical', 'quantum']
    .map(type => ({ type, algo: getDefaultAlgorithm(selectedProblem.value, type) }))
    .filter(r => r.algo));

const algorithmsModified = computed(() => isModifiedFromDefaults(selectedProblem.value, model.value));

function resetToRecommended() {
    const classical = getDefaultAlgorithm(selectedProblem.value, 'classical');
    const quantum = getDefaultAlgorithm(selectedProblem.value, 'quantum');
    if (classical) onAlgorithmChange('classical', classical);
    if (quantum) onAlgorithmChange('quantum', quantum);
}



const hardwares = computed(() => hardwaresStore.all);



const model = ref(models.models.find(m => m.id === props.modelId));

// Older saved models only have the n(q) mapping, so convert it to Q(n).
if (model.value && !model.value.qubitsNeeded) model.value.qubitsNeeded = utils.modelQubitsNeeded(model.value);

function updateSlowdown(hwSlowdown, advancedSlowdown) {
    model.value.hardwareSlowdown = hwSlowdown;
    model.value.advancedSlowdown = advancedSlowdown;
}

const selectedProblem = ref(findProblem(model.value.problemName));
const selectedHardware = ref(hardwares.value.find(h => h.hardwareName === model.value.hardwareName));

// On first load, select the default algorithms if the model still uses them.
function matchingAlgorithm(options, runtime, work) {
    return options.find(a => a.runtimeFormula === runtime && a.workFormula === work) || null;
}
selectedClassicalAlgorithm.value = matchingAlgorithm(availableClassicalAlgorithms.value,
    model.value.classicalRuntimeInput, model.value.classicalWork);
selectedQuantumAlgorithm.value = matchingAlgorithm(availableQuantumAlgorithms.value,
    model.value.quantumRuntimeInput, model.value.quantumWork);

onMounted(() => {
    model.value = Object.assign({}, models.models.find(m => m.id === props.modelId))
});

// Picking hardware copies its settings into the model. The watch is deep so
// the model also picks up later edits or renames of the user's own hardware.
watch(() => selectedHardware.value, (hardware) => {
    if (!hardware) return;
    if (model.value.hardwareName !== hardware.hardwareName || !sameHardwareFields(model.value, hardware)) {
        applyHardwareToModel(model.value, hardware);
    }
}, { deep: true });

// Editing a hardware setting of a preset creates the user's own copy of that
// preset and selects it. Later edits change the copy. This runs before the
// model is saved so the edit and the new name are saved together.
function keepHardwareInStep() {
    const current = selectedHardware.value;
    const fields = hardwareFieldsOf(model.value);
    if (!current || sameHardwareFields(fields, current)) return;
    if (hardwaresStore.isCustom(current)) {
        hardwaresStore.updateCustom(current.hardwareName, fields);
        return;
    }
    const edited = hardwaresStore.addEdited(current, fields);
    model.value.hardwareName = edited.hardwareName;
    selectedHardware.value = edited;
}

// Only the user's own hardware can be renamed or deleted.
const selectedIsCustom = computed(() => hardwaresStore.isCustom(selectedHardware.value));
const renaming = ref(false);
const newHardwareName = ref('');
const renameError = ref('');

function startRename() {
    newHardwareName.value = selectedHardware.value?.hardwareName || '';
    renameError.value = '';
    renaming.value = true;
}

function saveRename() {
    const error = hardwaresStore.renameCustom(selectedHardware.value.hardwareName, newHardwareName.value);
    if (error) {
        renameError.value = error;
        return;
    }
    model.value.hardwareName = selectedHardware.value.hardwareName;
    renaming.value = false;
}

function deleteSelectedHardware() {
    const hardware = selectedHardware.value;
    if (!hardware || !window.confirm(`Delete "${hardware.hardwareName}"? Models using it switch to ${hardware.basedOn || hardwaresStore.presets[0].hardwareName}.`)) return;
    hardwaresStore.removeCustom(hardware.hardwareName);
}

// If the selected hardware is deleted, switch back to the preset it came from.
watch(hardwares, (list) => {
    const current = selectedHardware.value;
    if (!current || list.some(h => h.hardwareName === current.hardwareName)) return;
    renaming.value = false;
    selectedHardware.value = (current.basedOn && list.find(h => h.hardwareName === current.basedOn)) || hardwaresStore.presets[0];
});

watch(() => selectedProblem.value, (problem) => {
    if (!problem) return;

    // Start from the problem's recommended algorithms.
    const classical = getDefaultAlgorithm(problem, 'classical');
    const quantum = getDefaultAlgorithm(problem, 'quantum');

    selectedClassicalAlgorithm.value = classical;
    selectedQuantumAlgorithm.value = quantum;

    // Batch-apply all model values at once to avoid intermediate states
    model.value.problemName = problem.problemName;
    model.value.qubitsNeeded = qubitsNeededFor(problem, quantum);
    delete model.value.qubitToProblemSize;
    if (classical) {
        model.value.classicalRuntimeInput = classical.runtimeFormula;
        model.value.classicalWork = classical.workFormula;
    }
    if (quantum) {
        model.value.quantumRuntimeInput = quantum.runtimeFormula;
        model.value.quantumWork = quantum.workFormula;
    }
}, { deep: true });

watch(() => model.value, (value) => {
    keepHardwareInStep();
    models.updateModel(props.modelId, value);
}, { deep: true });

const lockPLQR = computed(() => model.value.roadmapUnit !== "physical");

// The cost factor is computed (null in the model) until the user moves the
// slider, types a value or changes its yearly change. The inputs show this
// year's computed value without saving it, since a saved value counts as an
// edit to the hardware.
const costFactorComputed = computed(() => isComputedCostFactor(model.value.costFactor));
const computedCostFactorNow = computed(() => {
    const value = costFactorFunction({ ...model.value, costFactor: null })(currentYear);
    return Number.isFinite(value) ? utils.round(Math.max(value, 0), 1) : 0;
});
const isNumber = (value) => value !== '' && value != null && Number.isFinite(Number(value));
const costFactorInput = computed({
    get: () => costFactorComputed.value ? computedCostFactorNow.value : model.value.costFactor,
    set: (value) => {
        // Ignore an emptied box; Reset is the way back.
        if (isNumber(value)) model.value.costFactor = Number(value);
    },
});
// The yearly change only applies to a cost factor the user set, so changing it
// sets one: this year's computed value, changing by the new rate from now on.
const costImprovementRateInput = computed({
    get: () => model.value.costImprovementRate,
    set: (value) => {
        if (!isNumber(value)) return;
        if (costFactorComputed.value) model.value.costFactor = computedCostFactorNow.value;
        model.value.costImprovementRate = Math.min(Math.max(Number(value), -90), 90);
    },
});
// Back to the computed cost factor and the hardware's own yearly change (the
// preset's, for an edited copy). Imported hardware keeps its rate.
function resetCostFactor() {
    const hardware = selectedHardware.value;
    const preset = hardwaresStore.presets.find(p => p.hardwareName === (hardware?.basedOn || hardware?.hardwareName));
    model.value.costFactor = null;
    if (preset) model.value.costImprovementRate = preset.costImprovementRate;
}
// An emptied box would stay blank while the old value is still used.
function restoreEmptyBox(event, value) {
    if (event.target.value === '') event.target.value = value;
}

// The physical-logical qubit ratio comes from the hardware's two-qubit error
// rate (qecRatio.js). The error rate is a hardware setting: editing it makes
// an edited copy, like any other hardware input.
const qecNow = computed(() => qecSettings(model.value));
// Optional historical error-rate trend for this hardware's technology.
const modelTechnology = computed(() => hardwareTechnology(selectedHardware.value || model.value));
const historicalErrorFit = computed(() => historicalErrorRateChange(modelTechnology.value) == null
    ? null : historicalFit(modelTechnology.value, 'twoQubitError'));
const useHistoricalErrorTrend = computed(() => qecNow.value.errorRateTrend === 'historical');
function setErrorRateTrend(event) {
    model.value.qec = { ...(model.value.qec || {}), errorRateTrend: event.target.checked ? 'historical' : 'manual' };
}
function setQec(field, event, min, max) {
    const value = Number(event.target.value);
    if (event.target.value === '' || !Number.isFinite(value)) {
        event.target.value = qecNow.value[field];
        return;
    }
    const clamped = Math.min(Math.max(value, min), max);
    model.value.qec = { ...(model.value.qec || {}), [field]: clamped };
    event.target.value = clamped;
}



// const editMode = ref(true);
const editMode = ref(false);//misnamed??

function updateRoadmap(value) {
    model.value.roadmap = value.roadmap;
    model.value.extrapolationType = value.extrapolationType;
    model.value.roadmapUnit = value.roadmapUnit;
    if (value.dataPointTypes) {
        model.value.dataPointTypes = value.dataPointTypes;
    }
}

// Roadmap files only hold what the source reported. Calculator settings like
// PLQR and extrapolation stay in the model and are not written to the file.
const currentRoadmapsToExport = computed(() => {
    if (!model.value) return [];
    return [hardwareToRoadmap({
        hardware: selectedHardware.value || { hardwareName: model.value.hardwareName },
        series: model.value.roadmap || {},
        roadmapUnit: model.value.roadmapUnit || 'physical',
        dataPointTypes: model.value.dataPointTypes,
    })];
});

function handleImportSuccess({ roadmaps, settings = [], notes = [] }) {
    if (!Array.isArray(roadmaps) || roadmaps.length === 0) return;

    let firstAdded = null;
    roadmaps.forEach((rm, i) => {
        const m = model.value;
        // Older files include calculator settings. Newer ones use the current model's.
        // The ratio comes from this model's error rate, which the imported
        // hardware also takes. A fixed ratio in an older file is ignored.
        const fileSettings = settings[i] || {};
        const qec = qecSettings(m);
        const series = roadmapToQubitSeries(rm, {
            ratioAt: year => ratioForYear(qec, year),
            baseYear: new Date().getFullYear(),
        });
        notes.push(...series.notes);
        if (Object.keys(series.roadmap).length === 0) {
            notes.push(`${rm.title}: has no physical or logical qubit counts, so it was not added to the hardware list.`);
            return;
        }

        const preset = {
            hardwareName: rm.title || rm.organization || 'Imported Roadmap',
            penaltyInput: m.penaltyInput,
            processors: m.processors,
            hardwareSlowdown: m.hardwareSlowdown,
            costFactor: m.costFactor,
            quantumImprovementRate: m.quantumImprovementRate,
            costImprovementRate: m.costImprovementRate,
            qec: JSON.parse(JSON.stringify(m.qec || {})),
            roadmap: series.roadmap,
            dataPointTypes: series.dataPointTypes,
            roadmapUnit: series.roadmapUnit,
            extrapolationType: fileSettings.extrapolationType || m.extrapolationType || 'exponential',
            advancedSlowdown: m.advancedSlowdown,
            reference: rm.source?.url || rm.source?.citation || '',
            provenance: rm.provenance,
            technology: technologyFromModality(rm.modality),
            // Kept so exporting again writes back the file's original data.
            roadmapRecord: rm,
            importedSeries: series,
        };

        const added = hardwaresStore.addImported(preset);
        if (!firstAdded) firstAdded = added;
    });

    if (firstAdded) {
        selectedHardware.value = firstAdded;
    }
}

function removeModel() {
    models.removeModel(props.modelId);
}

function duplicateModel() {
    models.duplicateModel(props.modelId);
}

function getRelevantRoadmapPoints(data) {
    const keys = Object.keys(data);
    const result = {};

    if (keys.length <= 3) {
        return data;
    }

    result[keys[0]] = data[keys[0]];
    result[keys[keys.length - 1]] = data[keys[keys.length - 1]];

    const middleIndex = Math.floor((keys.length - 1) / 2);
    result[keys[middleIndex]] = data[keys[middleIndex]];

    return result;
}


function checkLimits() {
    if (model.value.quantumImprovementRate > 90) {
        model.value.quantumImprovementRate = 90;
    }
    else if (model.value.quantumImprovementRate < -90) {
        model.value.quantumImprovementRate = -90;
    }
    if (model.value.costImprovementRate > 90) {
        model.value.costImprovementRate = 90;
    }
    else if (model.value.costImprovementRate < -90) {
        model.value.costImprovementRate = -90;
    }

}


function updateFunctions(updatedValues) {
    model.value.classicalRuntimeInput = updatedValues.classicalRuntimeInput;
    model.value.quantumRuntimeInput = updatedValues.quantumRuntimeInput;
    model.value.penaltyInput = updatedValues.penaltyInput;
    model.value.classicalWork = updatedValues.classicalWork;
    model.value.quantumWork = updatedValues.quantumWork;
    model.value.processors = Number(updatedValues.processors);
    model.value.maxComputeTimeLog = updatedValues.maxComputeTimeLog;
}

function onAlgorithmChange(type, algorithm) {
    if (!hasValidFormulas(algorithm)) return;
    if (type === 'classical') {
        selectedClassicalAlgorithm.value = algorithm;
        model.value.classicalRuntimeInput = algorithm.runtimeFormula;
        model.value.classicalWork = algorithm.workFormula;
    } else if (type === 'quantum') {
        selectedQuantumAlgorithm.value = algorithm;
        model.value.quantumRuntimeInput = algorithm.runtimeFormula;
        model.value.quantumWork = algorithm.workFormula;
        model.value.qubitsNeeded = qubitsNeededFor(selectedProblem.value, algorithm);
    }
}

</script>

<template>
    <div class="" v-if="model">
        <div class="flex justify-between items-center border-b w-full px-8 py-2 bg-slate-100">
            <h2 class="text-xl text-center font-medium">{{ model.id }}. {{ model.problemName }} on {{
                model.hardwareName }}
                <span v-if="algorithmsModified" class="ml-1 align-middle rounded bg-amber-200 px-1 text-xs font-medium text-amber-900"
                    title="This model uses algorithms other than the recommended ones">Modified</span></h2>

            <div class="flex flex-wrap  items-center gap-4">
                <!-- toogle quantum only -->
                <label class="flex items-center gap-1 cursor-pointer">
                    <Switch v-model="editMode" :class="!editMode ? 'bg-gray-800' : 'bg-gray-400'"
                        class="relative inline-flex h-4 w-8 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-white/75">
                        <span class="sr-only">Advanced Options</span>
                        <span aria-hidden="true" :class="!editMode ? 'translate-x-4' : 'translate-x-0'"
                            class="pointer-events-none inline-block h-3 w-3 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out" />

                    </Switch>
                    <span class="text-sm" :class="!editMode ? 'text-gray-800' : 'text-gray-400'">
                        Advanced Options
                    </span>

                </label>
                <button
                    class="flex items-center justify-center rounded-md bg-red-50 ring-1 ring-opacity-50 ring-[#a32035] px-2 py-2 text-sm text-[#a32035] hover:bg-red-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#a32035] focus-visible:ring-offset-2"
                    @click="duplicateModel">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5"
                        stroke="currentColor" class="w-4 h-4">
                        <path stroke-linecap="round" stroke-linejoin="round"
                            d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 0 1-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 0 1 1.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 0 0-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 0 1-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 0 0-3.375-3.375h-1.5a1.125 1.125 0 0 1-1.125-1.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H9.75" />
                    </svg>
                </button>
                <button
                    class="flex items-center justify-center rounded-md bg-red-50  ring-1 ring-opacity-50 ring-red-900 px-2 py-2 text-sm text-red-900 hover:bg-red-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                    @click="removeModel"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"
                        stroke-width="1.5" stroke="currentColor" class="w-4 h-4">
                        <path stroke-linecap="round" stroke-linejoin="round"
                            d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                    </svg>
                </button>
            </div>
        </div>


        <!-- transition height -->
        <div class="px-8  py-2  justify-between items-center gap-8 transition-all duration-500 ease-in-out"
            :class="{ 'max-h-96 opacity-100 flex flex-wrap md:flex-nowrap': editMode, 'max-h-0 opacity-0   hidden ': !editMode }">
            <div class="w-full">
                <div class="flex items-center gap-2">
                    <label class="font-medium">Problem </label>
                    <ReferenceDialog title="References" classes="max-w-3xl">
                        <template #content>
                            <ProblemReferences />
                        </template>
                    </ReferenceDialog>
                </div>
                <ProblemPicker v-model="selectedProblem" />
            </div>

            <div class="w-full">
                <div class="flex items-center gap-2">
                    <label class="font-medium">Roadmap </label>
                    <ReferenceDialog title="References" classes="max-w-lg">
                        <template #content>
                            <HardwareReferences />
                        </template>
                    </ReferenceDialog>
                </div>

                <multiselect class="custom-multiselect" track-by="hardwareName" label="hardwareName"
                    v-model="selectedHardware" :options="hardwares" :searchable="true" :close-on-select="true"
                    :allowEmpty="false" :show-labels="false" placeholder="Pick a hardware provider">
                </multiselect>
                <div v-if="selectedIsCustom" class="mt-1 text-xs text-gray-600">
                    <div v-if="!renaming" class="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span v-if="selectedHardware.basedOn">Your copy of {{ selectedHardware.basedOn }}</span>
                        <span v-else-if="selectedHardware.roadmapRecord">Imported roadmap</span>
                        <span v-else>Your hardware</span>
                        <button type="button" class="underline hover:text-gray-900" @click="startRename">Rename</button>
                        <button type="button" class="underline hover:text-red-700" @click="deleteSelectedHardware">Delete</button>
                    </div>
                    <form v-else class="flex flex-wrap items-center gap-2" @submit.prevent="saveRename">
                        <input v-model="newHardwareName" class="min-w-0 flex-1 rounded border border-gray-300 px-1 py-0.5"
                            aria-label="Hardware name" />
                        <button type="submit" class="underline hover:text-gray-900">Save</button>
                        <button type="button" class="underline hover:text-gray-900" @click="renaming = false">Cancel</button>
                        <span v-if="renameError" class="w-full text-red-700">{{ renameError }}</span>
                    </form>
                </div>

            </div>

        </div>


        <div class="px-8 py-2 md:flex justify-between gap-8 transition-all duration-500 ease-in-out" v-show="!editMode"
            :class="{
                'max-h-screen pb-8 opacity-100': !editMode,
                'max-h-0 opacity-0 hidden': editMode
            }">
            <!-- LEFT HALF: problem, roadmap, penalty, qubits to size -->
            <div class="lg:grid grid-cols-2 gap-4 lg:w-2/4">
                <!-- Problem column -->
                <div>
                    <div class="flex justify-between mb-1">
                        <div class="flex items-center gap-2">
                            <label class="font-medium">Problem </label>
                            <ReferenceDialog title="References" classes="max-w-3xl">
                                <template #content>
                                    <ProblemReferences />
                                </template>
                            </ReferenceDialog>
                        </div>

                        <div class="flex items-center gap-2">
                        <ProblemBrowser :selected="selectedProblem" @select="selectedProblem = $event"
                            v-slot="{ openModal }">
                            <button class="rounded-md bg-gray-500 text-xs p-0.5 px-2 text-white hover:bg-gray-600"
                                @click="openModal">
                                Browse
                            </button>
                        </ProblemBrowser>
                        <!-- Advanced runtime / algorithm modal (only place you can change variant) -->
                        <ProblemRuntimeAdvanced :classicalRuntimeInput="model.classicalRuntimeInput"
                            :quantumRuntimeInput="model.quantumRuntimeInput" :penaltyInput="model.penaltyInput"
                            :classicalWork="model.classicalWork" :quantumWork="model.quantumWork"
                            :processors="model.processors"
                            :maxComputeTimeLog="model.maxComputeTimeLog"
                            :availableClassicalAlgorithms="availableClassicalAlgorithms"
                            :availableQuantumAlgorithms="availableQuantumAlgorithms"
                            :selectedClassicalAlgorithm="selectedClassicalAlgorithm"
                            :selectedQuantumAlgorithm="selectedQuantumAlgorithm"
                            :sizeParameter="selectedProblem?.sizeParameter"
                            :noSpeedup="!!selectedProblem?.noSpeedup"
                            @updateFunctions="updateFunctions"
                            @updateAlgorithmChange="onAlgorithmChange" v-slot="{ openModal }">
                            <button class="rounded-md bg-gray-500 text-xs p-0.5 px-2 text-white hover:bg-gray-600"
                                @click="openModal">
                                Algorithm Options
                            </button>
                        </ProblemRuntimeAdvanced>
                        </div>
                    </div>

                    <ProblemPicker v-model="selectedProblem" />

                    <!-- Problem description, what n means, and the recommended papers -->
                    <div v-if="selectedProblem" class="mt-2 rounded-lg bg-gray-50 p-2 text-xs text-gray-700">
                        <div v-if="selectedProblem.sizeParameter" class="font-medium">{{ selectedProblem.sizeParameter }}</div>
                        <p v-if="selectedProblem.description" class="mt-1">{{ selectedProblem.description }}</p>
                        <ul class="mt-1">
                            <li v-for="r in defaultReferences" :key="r.type">
                                <span class="capitalize">{{ r.type }}</span>:
                                <a v-if="r.algo.url" :href="r.algo.url" target="_blank"
                                    rel="noopener" class="text-blue-900 hover:underline"
                                    :title="algorithmCredit(r.algo)">{{ r.algo.name }}<span v-if="r.algo.year"> ({{ r.algo.year }})</span></a>
                                <span v-else :title="algorithmCredit(r.algo)" class="cursor-help">{{ r.algo.name }}<span v-if="r.algo.year"> ({{ r.algo.year }})</span></span>
                            </li>
                        </ul>
                        <p v-if="selectedProblem.noSpeedup" class="mt-1 text-amber-900">
                            No known quantum speedup: the best quantum algorithm in the sheet grows no slower than the best classical one.
                        </p>
                    </div>

                    <div v-if="algorithmsModified"
                        class="mt-2 flex items-center justify-between gap-2 rounded-lg bg-amber-50 p-2 text-xs text-amber-900">
                        <span><span class="rounded bg-amber-200 px-1 font-medium">Modified</span>
                            Not the recommended algorithms for this problem.</span>
                        <button type="button" class="shrink-0 font-medium hover:underline" @click="resetToRecommended">
                            Reset to recommended
                        </button>
                    </div>

                    <!-- Classical runtime preview -->
                    <div class="mt-2">
                        <p class="text-sm font-medium">Classical Runtime</p>
                        <div class="flex items-center justify-center gap-2 bg-gray-100 p-2 rounded-lg">
                            <span v-html="safeRenderKaTeX(model.classicalRuntimeInput)"></span>
                        </div>
                    </div>

                    <!-- Quantum runtime preview -->
                    <div class="mt-2">
                        <p class="text-sm font-medium">Quantum Runtime</p>
                        <div class="flex items-center justify-center gap-2 bg-gray-100 p-2 rounded-lg">
                            <span v-html="safeRenderKaTeX(model.quantumRuntimeInput)"></span>
                        </div>
                    </div>
                </div>

                <!-- Roadmap column (same as before) -->
                <div class="">
                    <div class="flex justify-between mb-1">
                        <div class="flex items-center gap-2">
                            <label class="font-medium">Roadmap </label>
                            <ReferenceDialog title="References" classes="max-w-lg">
                                <template #content>
                                    <HardwareReferences />
                                </template>
                            </ReferenceDialog>
                        </div>

                        <EditRoadmap :name="model.hardwareName" :roadmap="model.roadmap"
                            :extrapolationType="model.extrapolationType" @updateRoadmap="updateRoadmap" :technology="modelTechnology"
                            :roadmapUnit="model.roadmapUnit"
                            :currentRoadmaps="currentRoadmapsToExport" :dataPointTypes="model.dataPointTypes" @import-success="handleImportSuccess"
                            v-slot="{ openModal }">
                            <button
                                class="rounded-md bg-gray-500 text-xs   p-0.5 px-2  text-white hover:bg-gray-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/75"
                                @click="openModal">
                                Edit roadmap
                            </button>
                        </EditRoadmap>
                    </div>

                    <multiselect class="custom-multiselect" track-by="hardwareName" label="hardwareName"
                        v-model="selectedHardware" :options="hardwares" :searchable="true" :close-on-select="true"
                        :allowEmpty="false" :show-labels="false" placeholder="Pick a hardware provider">
                    </multiselect>
                    <div v-if="selectedIsCustom" class="mt-1 text-xs text-gray-600">
                        <div v-if="!renaming" class="flex flex-wrap items-center gap-x-3 gap-y-1">
                            <span v-if="selectedHardware.basedOn">Your copy of {{ selectedHardware.basedOn }}</span>
                            <span v-else-if="selectedHardware.roadmapRecord">Imported roadmap</span>
                            <span v-else>Your hardware</span>
                            <button type="button" class="underline hover:text-gray-900" @click="startRename">Rename</button>
                            <button type="button" class="underline hover:text-red-700" @click="deleteSelectedHardware">Delete</button>
                        </div>
                        <form v-else class="flex flex-wrap items-center gap-2" @submit.prevent="saveRename">
                            <input v-model="newHardwareName" class="min-w-0 flex-1 rounded border border-gray-300 px-1 py-0.5"
                                aria-label="Hardware name" />
                            <button type="submit" class="underline hover:text-gray-900">Save</button>
                            <button type="button" class="underline hover:text-gray-900" @click="renaming = false">Cancel</button>
                            <span v-if="renameError" class="w-full text-red-700">{{ renameError }}</span>
                        </form>
                    </div>

                    <table class="w-full table-auto mt-4 text-xs">
                        <thead class="bg-gray-100">
                            <tr class="text-left">
                                <th>Year</th>
                                <th>{{ model.roadmapUnit === 'logical' ? 'Logical' : 'Physical' }} qubits</th>
                            </tr>
                        </thead>
                        <tbody class="text-left">
                            <tr v-for="(value, key) in getRelevantRoadmapPoints(model.roadmap)" :key="key"
                                class="border-b">
                                <td class="p-1">
                                    {{ key }}
                                </td>
                                <td><span v-html="formatQubitCount(value)"></span>
                                    <span class="ml-1 text-[10px] text-gray-500"
                                        :class="pointType(model.dataPointTypes, key) === 'demonstrated' ? '' : 'italic'">{{
                                        pointType(model.dataPointTypes, key) === 'demonstrated' ? 'Demonstrated' : 'Projected' }}</span>
                                </td>
                            </tr>
                            <tr>
                                <td colspan="2" class="p-1 text-center">
                                    <EditRoadmap :name="model.hardwareName" :roadmap="model.roadmap"
                                        :extrapolationType="model.extrapolationType" @updateRoadmap="updateRoadmap" :technology="modelTechnology"
                                        :roadmapUnit="model.roadmapUnit"
                                                    :currentRoadmaps="currentRoadmapsToExport" :dataPointTypes="model.dataPointTypes" @import-success="handleImportSuccess"
                                        v-slot="{ openModal }">
                                        <button
                                            class="hover:underline text-xs text-blue-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                                            @click="openModal">
                                            See more
                                        </button>
                                    </EditRoadmap>
                                </td>
                            </tr>
                        </tbody>
                    </table>

                    <p class="mt-3 text-xs text-gray-600">
                        Used as published. After the last point the roadmap keeps the growth of its last step.
                    </p>

                </div>

                <!-- Connectivity penalty card -->
                <div class="flex flex-col">
                    <label class="font-medium text-sm">Connectivity Penalty</label>
                    <p class="text-xs text-gray-600">
                        The overhead to embed the quantum circuit in hardware with limited
                        connectivity.
                    </p>
                    <div class="flex items-center justify-center gap-2 bg-gray-100 p-2 rounded-lg">
                        <span v-html="safeRenderKaTeX(model.penaltyInput)"></span>
                    </div>
                </div>

                <!-- Qubits needed -->
                <div class="flex flex-col">
                    <label class="font-medium text-sm" for="qubits_needed">Logical Qubits Needed</label>
                    <p class="text-xs text-gray-600">
                        The logical qubits needed to solve a problem of size n. It's set from the
                        quantum algorithm, and the calculator finds the largest n that fits the
                        roadmap's logical qubits each year.
                        Use <code>n</code> in your expression. Examples:
                        <code>n</code>, <code>2*n + 3</code>, <code>n^2</code>, <code>log(n, 2)</code>.
                    </p>

                    <input id="qubits_needed" class="mt-1 bg-gray-100 p-2 rounded-lg text-sm" v-model="model.qubitsNeeded"
                        type="text" placeholder="n" />

                    <!-- live preview -->
                    <MappingPreview :expr="model.qubitsNeeded" :roadmap="model.roadmap" />
                </div>
            </div>

            <!-- RIGHT HALF: hardware slowdown & costs (unchanged content, just moved here) -->
            <div class="flex-1">
                <div>
                    <div class="flex gap-2 items-center justify-between">
                        <div class="flex items-center gap-2">
                            <label class="font-medium text-s" for="hardwareSlowdown">Classical Hardware Speed
                                Advantage</label>
                            <ReferenceDialog title="References" classes="max-w-lg">
                                <template #content>
                                    <h3 class="text-medium text-sm mt-4">
                                        Classical Hardware Speed Advantage
                                    </h3>
                                    <ul class="text-sm">
                                        <li class="ml-4 list-disc">
                                            <a class="text-[#a32035] hover:underline"
                                                href="https://arxiv.org/pdf/2310.15505.pdf" target="_blank"
                                                rel="noopener noreferrer">
                                                The Quantum Tortoise and the Classical Hare:
                                                A simple framework for understanding which
                                                problems quantum computing will accelerate (and
                                                which it won’t)
                                            </a>
                                        </li>
                                    </ul>
                                </template>
                            </ReferenceDialog>
                        </div>
                        <HardwareSlowdownAdvanced :advancedSlowdown="model.advancedSlowdown"
                            @updateSlowdown="updateSlowdown" v-slot="{ openModal }">
                            <button
                                class="rounded-md bg-gray-500 text-xs   p-0.5 px-2  text-white hover:bg-gray-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/75"
                                @click="openModal">
                                Advanced options
                            </button>
                        </HardwareSlowdownAdvanced>
                    </div>
                    <p class="text-xs text-gray-600">
                        The number of operations a classical computer could perform in the
                        time it takes a quantum computer to perform one.
                    </p>
                    <div class="flex items-center justify-between w-full gap-2 mt-2 mb-4">
                        <input class="flex-1 accent-gray-800" type="range" id="hardwareSlowdown" min="0" max="16"
                            step="0.01" v-model="model.hardwareSlowdown" />
                        <div
                            class="bg-gray-100 p-2 rounded-lg text-center w-1/5 flex items-center justify-center relative">
                            <span class="pr-2">10 </span>
                            <input class="w-[6ch] bg-transparent  absolute t-0 l-0 ml-14 mb-4 text-xs" type="number"
                                min="0" max="16" step="0.01" id="hardwareSlowdown" v-model="model.hardwareSlowdown" />
                        </div>
                        <div
                            class="bg-gray-100 p-2 rounded-lg text-center w-1/3 flex  items-center justify-center relative">
                            <input class="w-[6ch] bg-transparent  text-center" type="number" min="-90" max="90" step="1"
                                id="quantum_improvement_rate" v-model="model.quantumImprovementRate"
                                @input="checkLimits" />
                            <span class="text-xs text-gray-600 text-left">
                                % change per year
                            </span>
                        </div>
                    </div>
                </div>

                <div class="flex flex-col">
                    <div class="flex items-center justify-between gap-2">
                        <label class="font-medium text-s" for="costFactor">Classical Compute Cost Advantage</label>
                        <button type="button"
                            class="rounded-md bg-gray-500 text-xs p-0.5 px-2 text-white hover:bg-gray-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/75"
                            @click="resetCostFactor">
                            Reset
                        </button>
                    </div>
                    <p class="text-xs text-gray-600">
                        The cost of one quantum operation compared with one classical
                        operation. Computed from the hardware for each year until you change it.
                        Reset goes back to the computed value.
                    </p>
                    <div class="flex items-center justify-between w-full gap-2 mt-2 mb-4">
                        <input class="flex-1 accent-gray-800" type="range" id="costFactor" min="0" max="16" step="0.1"
                            v-model="costFactorInput" />
                        <div
                            class="bg-gray-100 p-2 rounded-lg text-center w-1/5 flex items-center justify-center relative">
                            <span class="pr-2">10 </span>
                            <input class="w-[6ch] bg-transparent  absolute t-0 l-0 ml-14 mb-4 text-xs" type="number"
                                min="0" max="16" step="0.1" id="costFactor" v-model="costFactorInput"
                                @blur="restoreEmptyBox($event, costFactorInput)" />
                        </div>
                        <div
                            class="bg-gray-100 p-2 rounded-lg text-center w-1/3 flex  items-center justify-center relative">
                            <input class="w-[6ch] bg-transparent  text-center" type="number" min="-90" max="90" step="1"
                                id="costImprovementRate" v-model="costImprovementRateInput"
                                @blur="restoreEmptyBox($event, costImprovementRateInput)" />
                            <span class="text-xs text-gray-600 text-left">
                                % change per year
                            </span>
                        </div>
                    </div>
                </div>

                <div class="flex flex-col relative mb-4">
                    <label class="font-medium text-s" for="two_qubit_error">Physical-Logical Qubit Ratio</label>
                    <div class="flex items-center justify-between w-full gap-2 mt-2 relative">
                        <div v-if="lockPLQR" class="absolute inset-0 bg-white bg-opacity-70 flex items-center justify-center
                                text-gray-800 text-sm font-semibold rounded-lg pointer-events-none
                                z-10 drop-shadow-lg px-4 text-center">
                            Not used: this roadmap is in logical qubits.
                        </div>
                        <div class="bg-gray-100 p-2 rounded-lg text-center flex-1 flex items-center justify-center gap-1">
                            <input class="w-[7ch] bg-transparent text-center" type="number" min="0.0001" max="5" step="0.01"
                                id="two_qubit_error" :value="qecNow.twoQubitError" :disabled="lockPLQR"
                                @change="setQec('twoQubitError', $event, 0.0001, 5)" />
                            <span class="text-xs text-gray-600 text-left">% two-qubit error</span>
                        </div>
                        <div class="bg-gray-100 p-2 rounded-lg text-center flex-1 flex items-center justify-center gap-1">
                            <input class="w-[6ch] bg-transparent text-center" type="number" min="-99" max="1000" step="1"
                                id="error_rate_change" :value="useHistoricalErrorTrend ? Number(qecNow.errorRateChange.toFixed(1)) : qecNow.errorRateChange" :disabled="lockPLQR || useHistoricalErrorTrend"
                                @change="setQec('errorRateChange', $event, -99, 1000)" />
                            <span class="text-xs text-gray-600 text-left">% change per year</span>
                        </div>
                    </div>
                    <label v-if="!lockPLQR && historicalErrorFit" class="mt-2 flex items-center gap-2 text-xs text-gray-700">
                        <input type="checkbox" :checked="useHistoricalErrorTrend" @change="setErrorRateTrend" />
                        Use the historical {{ technologyLabel(modelTechnology).toLowerCase() }} trend
                        ({{ ((historicalErrorFit.factorPerYear - 1) * 100).toFixed(1) }}% a year, built machines
                        {{ historicalErrorFit.years[0] }} to {{ historicalErrorFit.years[1] }})
                    </label>
                </div>
            </div>
        </div>



    </div>
</template>


<style src="vue-multiselect/dist/vue-multiselect.css"></style>

<style lang="css" scoped>
.custom-multiselect :deep(.multiselect__tags) .multiselect__tag {
    background-color: #a32035;
    z-index: 999 !important;

}

.custom-multiselect :deep(.multiselect__option) {
    background-color: white;
    color: #a32035;
    border-radius: 4px;
    padding: 0.25rem;
    margin: 0.25rem;
    font-size: 1rem;
    line-height: 1.5rem;
    /* height: 1.5rem; */
    box-sizing: border-box;
    outline: none;
    transition: all 0.2s ease-in-out;
    z-index: 999 !important;
    text-wrap: wrap;

}


.custom-multiselect :deep(.multiselect__content)-wrapper {

    z-index: 999 !important;
}

.custom-multiselect :deep(.multiselect__option)--highlight {
    background-color: #a32035;
    color: white;
    border-radius: 4px;
    padding: 0.25rem;
    margin: 0.25rem;
    font-size: 1rem;
    line-height: 1.5rem;
    /* height: 1.5rem; */
    box-sizing: border-box;
    outline: none;
    transition: all 0.2s ease-in-out;
    z-index: 999 !important;

}

/* Chrome, Safari, Edge, Opera */
.hide-arrow[type="number"]::-webkit-inner-spin-button,
.hide-arrow[type="number"]::-webkit-outer-spin-button {
    -webkit-appearance: none;
    margin: 0;
}

/* Firefox */
.hide-arrow[type="number"] {
    -moz-appearance: textfield;
}

/* General fallback for unsupported browsers */
.hide-arrow[type="number"] {
    appearance: textfield;
}
</style>
