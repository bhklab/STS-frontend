import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router';
import { Dropdown } from 'primereact/dropdown';
import { Hospital, Microscope } from 'lucide-react';
import DotPlot from '../components/DotPlot';
import { type PlotDataPoint, GENE_COLORS } from '../components/plotConstants';
import Heatmap from '../components/Heatmap';
import ViolinPlot from '../components/ViolinPlot';
import ImagingScatterPlot from '../components/ImagingScatterPlot';
import ClusterTileDetail, { type ExemplarTile, type ImagingCluster } from '../components/ClusterTileDetail';
import { Tooltip, type TooltipPassThroughOptions } from 'primereact/tooltip';
import { ProgressSpinner } from 'primereact/progressspinner';
import { MultiSelect } from 'primereact/multiselect';
import apiClient from '../api/axiosClient';

interface Dataset {
    id: number;
    name: string;
    clinical: boolean;
    description?: string;
    version?: string;
    layers?: string[];
}

interface Gene {
    gene_id: string;
    name: string;
}

interface Drug {
    treatment_id: string;
    cid: string;
}

interface AgeRange {
    label: string;
    min: number;
    max: number;
}

const AGE_RANGES: AgeRange[] = [
    { label: '0-14', min: 0, max: 14 },
    { label: '15-24', min: 15, max: 24 },
    { label: '25-34', min: 25, max: 34 },
    { label: '35-44', min: 35, max: 44 },
    { label: '45-54', min: 45, max: 54 },
    { label: '55-64', min: 55, max: 64 },
    { label: '65-74', min: 65, max: 74 },
    { label: '75-84', min: 75, max: 84 },
    { label: '85-94', min: 85, max: 94 },
    { label: '95+', min: 95, max: 110 }
];

const VISUALIZATION_TYPES = ['Scatter Plot', 'Heatmap', 'Violin Plot'];
const RESPONSE_TYPES = ['AAC', 'IC50'];
const CLUSTER_COUNTS = [5, 10, 15, 20, 25, 30];
const IMAGING_COLOR_OPTIONS = ['cluster', 'histology', 'tissue'] as const;
type ImagingColorBy = (typeof IMAGING_COLOR_OPTIONS)[number];

// Settings that can be pre-selected from the page URL, so a link (e.g. from the AI assistant)
// opens straight to a ready plot. Every parameter is optional; anything missing or not
// recognised falls back to the normal default. List parameters are repeated, e.g.
//
//   /visualizations?dataset=3&layer=RNA-seq&plot=Violin%20Plot&genes=TP53&genes=MDM2&sex=Female
//
//   dataset        dataset id
//   layer          data layer name, e.g. RNA-seq, Mutation, Treatment Response, Pathology
//   plot           Scatter Plot | Heatmap | Violin Plot
//   genes          gene symbols or ids (up to 10)
//   drugs          drug treatment ids (up to 10, Treatment Response only)
//   response       AAC | IC50 (Treatment Response only)
//   clusters       5 | 10 | 15 | 20 | 25 | 30 (Pathology only)
//   color          cluster | histology | tissue (Pathology only)
//   sex, age, subtype, race, histology, fda   filters, matching the filter options on the page
interface VisualizationLink {
    datasetId: number | null;
    layer: string | null;
    plot: string | null;
    genes: string[];
    drugs: string[];
    response: string | null;
    clusters: number | null;
    color: ImagingColorBy | null;
    sex: string[];
    age: string[];
    subtype: string[];
    race: string[];
    histology: string[];
    fda: string | null;
}

const readVisualizationLink = (searchParams: URLSearchParams): VisualizationLink => {
    // Only keep a single value if it is one of the allowed options
    const pickAllowed = (value: string | null, allowed: string[]) =>
        value !== null && allowed.includes(value) ? value : null;

    const datasetId = Number(searchParams.get('dataset'));
    const clusters = Number(searchParams.get('clusters'));
    const color = searchParams.get('color');
    const allAgeLabels = AGE_RANGES.map(range => range.label);

    return {
        datasetId: Number.isInteger(datasetId) && datasetId > 0 ? datasetId : null,
        layer: searchParams.get('layer'),
        plot: pickAllowed(searchParams.get('plot'), VISUALIZATION_TYPES),
        genes: searchParams.getAll('genes'),
        drugs: searchParams.getAll('drugs'),
        response: pickAllowed(searchParams.get('response'), RESPONSE_TYPES),
        clusters: CLUSTER_COUNTS.includes(clusters) ? clusters : null,
        color: IMAGING_COLOR_OPTIONS.find(option => option === color) ?? null,
        sex: searchParams.getAll('sex'),
        age: searchParams.getAll('age').filter(label => allAgeLabels.includes(label)),
        subtype: searchParams.getAll('subtype'),
        race: searchParams.getAll('race'),
        histology: searchParams.getAll('histology'),
        fda: pickAllowed(searchParams.get('fda'), ['Yes', 'No'])
    };
};

// Find the options whose id or name matches the requested values (ignoring upper/lower case)
const findRequestedOptions = <Option,>(
    options: Option[],
    requested: string[],
    getNames: (option: Option) => string[]
): Option[] => {
    const wanted = requested.map(value => value.toLowerCase());
    const matches = options.filter(option =>
        getNames(option).some(name => wanted.includes(String(name).toLowerCase()))
    );
    return matches.slice(0, 10); // the selectors allow at most 10
};

const tooltipPt: TooltipPassThroughOptions = {
    arrow: {
        style: {
            borderBottomColor: 'rgba(31, 41, 55, 0.92)'
        }
    },
    text: {
        style: {
            background: 'rgba(31, 41, 55, 0.92)',
            color: '#fff',
            padding: '6px 10px',
            borderRadius: '6px',
            fontSize: '12px',
            lineHeight: '1.4',
            whiteSpace: 'nowrap',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1)'
        }
    }
};

const Visualizations: React.FC = () => {
    // Settings requested in the URL. Read once when the page opens.
    const [searchParams, setSearchParams] = useSearchParams();
    const [initialLink] = useState(() => readVisualizationLink(searchParams));

    // The link is applied step by step as datasets, layers and genes/drugs load.
    // Set to null as soon as the user changes the dataset or layer themselves.
    const linkRef = useRef<VisualizationLink | null>(initialLink);

    const [clinical, setClinical] = useState(false);
    const [dataset, setDataset] = useState<Dataset | null>(null);
    const [preclinicalDatasets, setPreclinicalDatasets] = useState<Dataset[]>([]);
    const [clinicalDatasets, setClinicalDatasets] = useState<Dataset[]>([]);

    const [availableVisualizations, setAvailableVisualizations] = useState<String[]>(VISUALIZATION_TYPES);
    const [visualization, setVisualization] = useState(initialLink.plot ?? 'Scatter Plot');

    // Data layer state
    const [availableLayers, setAvailableLayers] = useState<String[]>([]);
    const [layer, setLayer] = useState<String>('RNA-seq');

    // Response type state
    const [availableResponseTypes, setAvailableResponseTypes] = useState<String[]>(RESPONSE_TYPES);
    const [responseType, setResponseType] = useState<String>(initialLink.response ?? 'AAC');

    // Gene state
    const [availableGenes, setAvailableGenes] = useState<Gene[]>([]);
    const [selectedGenes, setSelectedGenes] = useState<Gene[]>([]);
    const [retrievingGenes, setRetrievingGenes] = useState(false);

    // Drug State
    const [availableDrugs, setAvailableDrugs] = useState<Drug[]>([]);
    const [selectedDrugs, setSelectedDrugs] = useState<Drug[]>([]);
    const [retrievingDrugs, setRetrievingDrugs] = useState(false);

    // Imaging State
    const [imagingData, setImagingData] = useState<{
        points: ExemplarTile[];
        clusters: ImagingCluster[];
        total_tiles: number;
        n_clusters: number;
    } | null>(null);
    const [retrievingImaging, setRetrievingImaging] = useState(false);
    const [selectedClusterId, setSelectedClusterId] = useState<number | null>(null);
    const [nClusters, setNClusters] = useState<number>(initialLink.clusters ?? 10);
    const [imagingColorBy, setImagingColorBy] = useState<ImagingColorBy>(initialLink.color ?? 'cluster');

    // Plot Data state
    const [plotData, setPlotData] = useState<Record<string, PlotDataPoint[]>>({});

    // Filter state
    const [filterSex, setFilterSex] = useState<string[]>(initialLink.sex);
    const [filterAge, setFilterAge] = useState<string[]>(initialLink.age);
    const [filterSecondLevel, setFilterSecondLevel] = useState<string[]>(initialLink.subtype);
    const [filterFdaApproval, setFilterFdaApproval] = useState<string | null>(initialLink.fda);
    const [filterRace, setFilterRace] = useState<string[]>(initialLink.race);
    const [filterHistology, setFilterHistology] = useState<string[]>(initialLink.histology);

    const isTreatment = layer === 'Treatment Response'; // True, if 'Treatment Response' is selected
    const isImaging = layer === 'Pathology'; // True, if 'Pathology' is selected
    const entityLabel = useMemo(() => {
        if (isTreatment) return 'Drug';
        if (isImaging) return 'Morphology';
        if (layer === 'RPPA') return 'Antigen';
        if (layer === 'MiRNA') return 'miRNA';
        if (layer === 'Methylation') return 'Probe';
        return 'Gene';
    }, [isTreatment, isImaging, layer]);
    const valueLabel = isTreatment ? (responseType === 'IC50' ? 'IC50 Response' : 'AAC Response') : 'Value'; // Defining y-axis values

    const hasActiveFilters =
        filterSex.length > 0 ||
        filterAge.length > 0 ||
        filterSecondLevel.length > 0 ||
        filterRace.length > 0 ||
        filterHistology.length > 0 ||
        filterFdaApproval !== null;

    // Format data for plots based on layer and responseType
    const formattedPlotData = useMemo<Record<string, PlotDataPoint[]>>(() => {
        if (!plotData || Object.keys(plotData).length === 0) return {};

        let data: Record<string, PlotDataPoint[]>;
        if (!isTreatment) {
            data = plotData as Record<string, PlotDataPoint[]>;
        } else {
            const metric = responseType === 'IC50' ? 'ic50_recomputed' : 'aac_recomputed';
            const transformed: Record<string, PlotDataPoint[]> = {};
            for (const [drugName, items] of Object.entries(plotData)) {
                transformed[drugName] = (items as any[])
                    .filter(p => p[metric] !== null && p[metric] !== undefined && !isNaN(Number(p[metric])))
                    .map(p => ({
                        ...p,
                        cellLine: p.cellLine,
                        value: Number(p[metric]),
                        tissue: p.tissue
                    }));
            }
            data = transformed;
        }

        // Apply filters
        const filtered: Record<string, PlotDataPoint[]> = {};
        for (const [key, points] of Object.entries(data)) {
            const fp = points.filter(p => {
                if (filterSex.length > 0) {
                    const s = String(p.sex ?? '').toUpperCase();
                    const match = filterSex.some(sel => {
                        const u = sel.toUpperCase();
                        if (u === s) return true;
                        if ((u === 'MALE' || u === 'M') && (s === 'M' || s === 'MALE')) return true;
                        if ((u === 'FEMALE' || u === 'F') && (s === 'F' || s === 'FEMALE')) return true;
                        return false;
                    });
                    if (!match) return false;
                }
                if (filterAge.length > 0) {
                    if (p.age == null || p.age === '' || isNaN(Number(p.age))) return false;
                    const ageNum = Number(p.age);
                    const matchesAge = filterAge.some(selectedRange => {
                        const range = AGE_RANGES.find(r => r.label === selectedRange);
                        return range && ageNum >= range.min && ageNum <= range.max;
                    });
                    if (!matchesAge) return false;
                }
                if (filterSecondLevel.length > 0 && !filterSecondLevel.includes(String(p.second_level ?? '')))
                    return false;
                if (filterRace.length > 0 && !filterRace.includes(String(p.race ?? ''))) return false;
                if (filterHistology.length > 0 && !filterHistology.includes(String(p.histology ?? ''))) return false;
                if (filterFdaApproval !== null) {
                    const approved = Boolean(p.fda_approval);
                    if (filterFdaApproval === 'Yes' && !approved) return false;
                    if (filterFdaApproval === 'No' && approved) return false;
                }
                return true;
            });
            if (fp.length > 0) filtered[key] = fp;
        }
        return filtered;
    }, [
        plotData,
        isTreatment,
        responseType,
        filterSex,
        filterAge,
        filterSecondLevel,
        filterFdaApproval,
        filterRace,
        filterHistology
    ]);

    useEffect(() => {
        const getDatasets = async () => {
            const res = await apiClient.get('/api/datasets/all');
            const clinicalList: Dataset[] = [];
            const preclinicalList: Dataset[] = [];
            res.data.forEach((d: Dataset) => {
                if (d.clinical) {
                    clinicalList.push(d);
                } else {
                    preclinicalList.push(d);
                }
            });
            setClinicalDatasets(clinicalList);
            setPreclinicalDatasets(preclinicalList);

            // Open the dataset requested in the link, if it exists
            const linkedDataset = res.data.find((d: Dataset) => d.id === linkRef.current?.datasetId);
            if (linkedDataset) {
                setClinical(linkedDataset.clinical);
                setDataset(linkedDataset);
            } else if (res.data.length > 0) {
                setDataset(res.data[0]);
            }
        };
        getDatasets();
    }, []);

    useEffect(() => {
        if (dataset) {
            getDataLayers(dataset.id);
        }
    }, [dataset]);

    const clearFilters = () => {
        setFilterSex([]);
        setFilterAge([]);
        setFilterSecondLevel([]);
        setFilterFdaApproval(null);
        setFilterRace([]);
        setFilterHistology([]);
    };

    // Once the user changes the selection themselves, stop applying the link
    // and remove it from the URL so a refresh doesn't bring it back.
    const stopUsingLink = () => {
        if (linkRef.current === null) return;
        linkRef.current = null;
        setSearchParams({}, { replace: true });
    };

    const selectDataset = async (dataset: Dataset) => {
        stopUsingLink();
        setDataset(dataset);
        setAvailableLayers([]);
        setAvailableGenes([]);
        setAvailableDrugs([]);
        setSelectedGenes([]);
        setSelectedDrugs([]);
        setPlotData({});
        setImagingData(null);
        setSelectedClusterId(null);
        clearFilters();
    };

    const getImagingClustering = async (dataset_id: number, numClusters: number = 10) => {
        setRetrievingImaging(true);
        setImagingData(null);
        setSelectedClusterId(null);
        try {
            const res = await apiClient.get('/api/data-layer/imaging/clustering', {
                params: {
                    dataset_id: dataset_id,
                    sample_size: 5000,
                    n_clusters: numClusters
                }
            });
            setImagingData(res.data);
        } catch (err) {
            console.error('Failed to retrieve imaging clustering:', err);
            setImagingData(null);
        } finally {
            setRetrievingImaging(false);
        }
    };

    const getDataLayers = async (dataset_id: number) => {
        const res = await apiClient.get(`/api/datasets/data-layers`, {
            params: {
                dataset_id: dataset_id
            }
        });
        setSelectedGenes([]);
        setSelectedDrugs([]);
        setPlotData({});
        setImagingData(null);
        setSelectedClusterId(null);
        // Use the layer requested in the link if this dataset has it, otherwise the first one
        const linkedLayer = res.data.find((name: string) => name === linkRef.current?.layer);
        const firstLayer = linkedLayer ?? res.data[0];
        setLayer(firstLayer);
        if (firstLayer === 'Treatment Response') {
            if (!responseType) setResponseType('AAC');
            getAvailableDrugs(dataset_id);
        } else if (firstLayer === 'Pathology') {
            getImagingClustering(dataset_id, nClusters);
        } else {
            getAvailableGenes(dataset_id, firstLayer);
        }
        setAvailableLayers(res.data);
    };

    const handleToggleClinical = (isClinical: boolean) => {
        setClinical(isClinical);
        const targetList = isClinical ? clinicalDatasets : preclinicalDatasets;
        if (targetList.length > 0) {
            selectDataset(targetList[0]);
        }
    };

    const selectDataLayer = async (layer: String) => {
        stopUsingLink();
        setLayer(layer);
        setSelectedGenes([]);
        setSelectedDrugs([]);
        setPlotData({});
        setImagingData(null);
        setSelectedClusterId(null);
        clearFilters();
        if (!dataset) return;
        if (layer === 'Treatment Response') {
            if (!responseType) setResponseType('AAC');
            getAvailableDrugs(dataset.id);
        } else if (layer === 'Pathology') {
            getImagingClustering(dataset.id, nClusters);
        } else {
            getAvailableGenes(dataset.id, layer);
        }
    };

    const getAvailableGenes = async (dataset_id: number, layer: String) => {
        setRetrievingGenes(true);
        setAvailableGenes([]);
        try {
            const res = await apiClient.get(`/api/datasets/genes`, {
                params: {
                    dataset_id: dataset_id,
                    molecular_profile: layer
                }
            });
            setAvailableGenes(res.data);

            // Select the genes requested in the link (matched by symbol or id) and draw the plot
            const linkedGenes = findRequestedOptions<Gene>(res.data, linkRef.current?.genes ?? [], gene => [
                gene.name,
                gene.gene_id
            ]);
            if (linkedGenes.length > 0) {
                selectGenes(linkedGenes, dataset_id, layer);
            }
        } catch (err) {
            console.error('Failed to retrieve genes/antigens/probes:', err);
            setAvailableGenes([]);
        } finally {
            setRetrievingGenes(false);
        }
    };

    // datasetId and layerName are passed in when called during page load (from a link),
    // since the dataset and layer state may not have updated yet at that point.
    const selectGenes = async (genes: Gene[], datasetId = dataset?.id, layerName = layer) => {
        setSelectedGenes(genes);
        if (!datasetId || genes.length === 0) {
            setPlotData({});
            return;
        }
        const res = await apiClient.get(`/api/data-layer/molecular-profile`, {
            params: {
                dataset_id: datasetId,
                molecular_profile: layerName,
                gene: genes.map((gene: Gene) => gene.gene_id)
            },
            paramsSerializer: {
                indexes: null // serializes as ?gene=ID1&gene=ID2
            }
        });
        // Clinical data returns `sample` instead of `cellLine`; normalize to a common shape
        const normalized: Record<string, PlotDataPoint[]> = {};
        for (const [geneName, points] of Object.entries(res.data as Record<string, any[]>)) {
            normalized[geneName] = points.map(p => ({
                ...p,
                cellLine: p.cellLine ?? String(p.sample),
                value: p.value ?? (p.mutation !== undefined ? (p.mutation ? 1 : 0) : 0),
                tissue: p.tissue
            }));
        }
        setPlotData(normalized);
    };

    const getAvailableDrugs = async (dataset_id: number) => {
        setRetrievingDrugs(true);
        setAvailableDrugs([]);
        try {
            const res = await apiClient.get(`/api/datasets/drugs`, {
                params: {
                    dataset_id: dataset_id
                }
            });
            setAvailableDrugs(res.data);

            // Select the drugs requested in the link and draw the plot
            const linkedDrugs = findRequestedOptions<Drug>(res.data, linkRef.current?.drugs ?? [], drug => [
                drug.treatment_id
            ]);
            if (linkedDrugs.length > 0) {
                selectDrugs(linkedDrugs, dataset_id);
            }
        } catch (err) {
            console.error('Failed to retrieve drugs:', err);
            setAvailableDrugs([]);
        } finally {
            setRetrievingDrugs(false);
        }
    };

    // datasetId is passed in when called during page load (from a link), see selectGenes
    const selectDrugs = async (drugs: Drug[], datasetId = dataset?.id) => {
        setSelectedDrugs(drugs);
        if (!datasetId || drugs.length === 0) {
            setPlotData({});
            return;
        }
        const res = await apiClient.get(`/api/data-layer/treatment-response`, {
            params: {
                dataset_id: datasetId,
                drug: drugs.map((drug: Drug) => drug.treatment_id)
            },
            paramsSerializer: {
                indexes: null // serializes as ?drug=ID1&drug=ID2
            }
        });
        setPlotData(res.data);
    };

    return (
        <div className="w-full bg-background px-10 py-24 min-h-screen">
            <div
                className={`flex flex-row gap-4 max-w-[2000px] m-auto justify-center items-start wrap:justify-start wrap:flex-col wrap:w-full`}
            >
                <Tooltip target=".preclinical-icon" pt={tooltipPt} />
                <Tooltip target=".clinical-icon" pt={tooltipPt} />
                <div className="flex flex-col w-60 gap-4 bg-white p-4 rounded-md shadow-card border border-border/75 wrap:w-full wrap:flex-row wrap:flex-wrap">
                    <div className="flex flex-row">
                        <div className="flex flex-row gap-4 justify-center">
                            <div
                                className={`p-2 rounded-md cursor-pointer ${!clinical ? 'bg-subsection-1' : ''} hover:bg-subsection-1 preclinical-icon`}
                                onClick={() => handleToggleClinical(false)}
                                data-pr-tooltip="Pre-clinical data"
                                data-pr-position="top"
                                data-pr-at="center top-10"
                            >
                                <Microscope className={`${!clinical ? 'text-primary' : 'text-text-primary'}`} />
                            </div>

                            <div
                                className={`p-2 rounded-md cursor-pointer ${clinical ? 'bg-subsection-1' : ''} hover:bg-subsection-1 clinical-icon`}
                                onClick={() => handleToggleClinical(true)}
                                data-pr-tooltip="Clinical data"
                                data-pr-position="top"
                                data-pr-at="center top-10"
                            >
                                <Hospital className={`${clinical ? 'text-primary' : 'text-text-primary'}`} />
                            </div>
                        </div>
                    </div>
                    <div className="flex">
                        {clinical ? (
                            <Dropdown
                                value={dataset}
                                onChange={e => selectDataset(e.value)}
                                options={clinicalDatasets}
                                optionLabel="name"
                                placeholder="Select a clinical dataset"
                                className="w-full wrap:w-14rem"
                            />
                        ) : (
                            <Dropdown
                                value={dataset}
                                onChange={e => selectDataset(e.value)}
                                options={preclinicalDatasets}
                                optionLabel="name"
                                placeholder="Select a preclinical dataset"
                                className="w-full wrap:w-14rem"
                            />
                        )}
                    </div>
                    <div className="flex">
                        <Dropdown
                            value={visualization}
                            onChange={e => setVisualization(e.value)}
                            options={availableVisualizations}
                            placeholder="Select a visualization"
                            className="w-full wrap:w-14rem"
                        />
                    </div>
                    <div className="flex">
                        <Dropdown
                            value={layer}
                            onChange={e => selectDataLayer(e.value)}
                            options={availableLayers}
                            placeholder="Select a molecular profile"
                            className="w-full wrap:w-14rem"
                        />
                    </div>
                    {layer === 'Treatment Response' && (
                        <div className="flex">
                            <Dropdown
                                value={responseType}
                                onChange={e => setResponseType(e.value)}
                                options={availableResponseTypes}
                                placeholder="Select a response type"
                                className="w-full wrap:w-14rem"
                            />
                        </div>
                    )}
                    {layer === 'Pathology' ? (
                        <>
                            <div className="flex">
                                <Dropdown
                                    value={nClusters}
                                    onChange={e => {
                                        setNClusters(e.value);
                                        if (dataset) getImagingClustering(dataset.id, e.value);
                                    }}
                                    options={[
                                        { label: '5 Clusters', value: 5 },
                                        { label: '10 Clusters', value: 10 },
                                        { label: '15 Clusters', value: 15 },
                                        { label: '20 Clusters', value: 20 },
                                        { label: '25 Clusters', value: 25 },
                                        { label: '30 Clusters', value: 30 }
                                    ]}
                                    optionLabel="label"
                                    placeholder="Select clusters"
                                    className="w-full wrap:w-14rem"
                                />
                            </div>
                            <div className="flex">
                                <Dropdown
                                    value={imagingColorBy}
                                    onChange={e => setImagingColorBy(e.value)}
                                    options={[
                                        { label: 'Color by Cluster', value: 'cluster' },
                                        { label: 'Color by Histology', value: 'histology' },
                                        { label: 'Color by Tissue', value: 'tissue' }
                                    ]}
                                    optionLabel="label"
                                    placeholder="Color by"
                                    className="w-full wrap:w-14rem"
                                />
                            </div>
                        </>
                    ) : layer === 'Treatment Response' ? (
                        <div className="flex gap-2 items-center max-w-[270px]">
                            <MultiSelect
                                value={selectedDrugs}
                                onChange={e => selectDrugs(e.value)}
                                options={availableDrugs}
                                optionLabel="treatment_id"
                                dataKey="treatment_id"
                                filter
                                selectionLimit={10}
                                virtualScrollerOptions={{ itemSize: 40 }}
                                display="chip"
                                placeholder="Select a drug"
                                className="w-full wrap:w-14rem"
                            />
                            {retrievingDrugs && (
                                <div className="flex flex-row justify-center">
                                    <ProgressSpinner style={{ width: '20px', height: '20px' }} strokeWidth="4" />
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="flex gap-2 items-center max-w-[270px]">
                            <MultiSelect
                                value={selectedGenes}
                                onChange={e => selectGenes(e.value)}
                                options={availableGenes}
                                optionLabel="name"
                                dataKey="gene_id"
                                filter
                                filterBy="name,gene_id"
                                selectionLimit={10}
                                virtualScrollerOptions={{ itemSize: 40 }}
                                display="chip"
                                placeholder={`Select ${entityLabel.toLowerCase()}`}
                                className="w-full wrap:w-14rem"
                            />
                            {retrievingGenes && (
                                <div className="flex flex-row justify-center">
                                    <ProgressSpinner style={{ width: '20px', height: '20px' }} strokeWidth="4" />
                                </div>
                            )}
                        </div>
                    )}

                    {/* Optional Filters */}
                    {Object.keys(plotData).length > 0 && (
                        <>
                            <div className="flex items-center justify-between border-t border-border/50 pt-3 mt-1">
                                <span className="text-xs font-medium text-text-primary/60 uppercase tracking-wide">
                                    Optional Filters
                                </span>
                                {hasActiveFilters && (
                                    <button
                                        type="button"
                                        onClick={clearFilters}
                                        className="text-xs text-primary hover:underline font-medium cursor-pointer"
                                    >
                                        Clear all
                                    </button>
                                )}
                            </div>

                            {/* Sex filter — available for both pre-clinical & clinical */}
                            {(() => {
                                const options = [
                                    ...new Set(
                                        Object.values(plotData)
                                            .flat()
                                            .map(p => String(p.sex ?? ''))
                                            .filter(Boolean)
                                    )
                                ].sort();
                                return options.length > 0 ? (
                                    <div className="flex">
                                        <MultiSelect
                                            value={filterSex}
                                            onChange={e => setFilterSex(e.value)}
                                            options={options}
                                            display="chip"
                                            placeholder="Filter by sex"
                                            className="w-full wrap:w-14rem text-sm"
                                        />
                                    </div>
                                ) : null;
                            })()}

                            {/* Age filter */}
                            {(() => {
                                const presentRanges = AGE_RANGES.filter(range =>
                                    Object.values(plotData)
                                        .flat()
                                        .some(p => {
                                            if (p.age == null || p.age === '' || isNaN(Number(p.age))) return false;
                                            const ageNum = Number(p.age);
                                            return ageNum >= range.min && ageNum <= range.max;
                                        })
                                ).map(r => r.label);

                                return presentRanges.length > 0 ? (
                                    <div className="flex">
                                        <MultiSelect
                                            value={filterAge}
                                            onChange={e => setFilterAge(e.value)}
                                            options={presentRanges}
                                            display="chip"
                                            placeholder="Filter by age"
                                            className="w-full wrap:w-14rem text-sm"
                                        />
                                    </div>
                                ) : null;
                            })()}

                            {/* Subtype (second_level) — pre-clinical only */}
                            {!clinical &&
                                (() => {
                                    const options = [
                                        ...new Set(
                                            Object.values(plotData)
                                                .flat()
                                                .map(p => String(p.second_level ?? ''))
                                                .filter(Boolean)
                                        )
                                    ].sort();
                                    return options.length > 0 ? (
                                        <div className="flex">
                                            <MultiSelect
                                                value={filterSecondLevel}
                                                onChange={e => setFilterSecondLevel(e.value)}
                                                options={options}
                                                display="chip"
                                                placeholder="Filter by subtype"
                                                className="w-full wrap:w-14rem text-sm"
                                            />
                                        </div>
                                    ) : null;
                                })()}

                            {/* Race — clinical only */}
                            {clinical &&
                                (() => {
                                    const options = [
                                        ...new Set(
                                            Object.values(plotData)
                                                .flat()
                                                .map(p => String(p.race ?? ''))
                                                .filter(Boolean)
                                        )
                                    ].sort();
                                    return options.length > 0 ? (
                                        <div className="flex">
                                            <MultiSelect
                                                value={filterRace}
                                                onChange={e => setFilterRace(e.value)}
                                                options={options}
                                                display="chip"
                                                placeholder="Filter by race"
                                                className="w-full wrap:w-14rem text-sm"
                                            />
                                        </div>
                                    ) : null;
                                })()}

                            {/* Histology — clinical only */}
                            {clinical &&
                                (() => {
                                    const options = [
                                        ...new Set(
                                            Object.values(plotData)
                                                .flat()
                                                .map(p => String(p.histology ?? ''))
                                                .filter(Boolean)
                                        )
                                    ].sort();
                                    return options.length > 0 ? (
                                        <div className="flex">
                                            <MultiSelect
                                                value={filterHistology}
                                                onChange={e => setFilterHistology(e.value)}
                                                options={options}
                                                display="chip"
                                                placeholder="Filter by histology"
                                                className="w-full wrap:w-14rem text-sm"
                                            />
                                        </div>
                                    ) : null;
                                })()}

                            {/* FDA Approval — treatment response only */}
                            {isTreatment &&
                                (() => {
                                    const hasField = Object.values(plotData)
                                        .flat()
                                        .some(p => p.fda_approval != null);
                                    return hasField ? (
                                        <div className="flex">
                                            <Dropdown
                                                value={filterFdaApproval}
                                                onChange={e => setFilterFdaApproval(e.value)}
                                                options={[
                                                    { label: 'Any Drug Status', value: null },
                                                    { label: 'FDA Approved', value: 'Yes' },
                                                    { label: 'Not FDA Approved', value: 'No' }
                                                ]}
                                                optionLabel="label"
                                                optionValue="value"
                                                placeholder="FDA approval"
                                                className="w-full wrap:w-14rem text-sm"
                                            />
                                        </div>
                                    ) : null;
                                })()}
                        </>
                    )}
                </div>
                <div className="flex flex-col flex-1 gap-6 wrap:w-full">
                    <div className="flex flex-1 bg-white rounded-md shadow-card border border-border/75 p-6 wrap:w-full wrap:flex-0">
                        {layer === 'Pathology' ? (
                            retrievingImaging ? (
                                <div className="flex flex-col flex-1 justify-center items-center h-full min-h-[450px] gap-4">
                                    <ProgressSpinner style={{ width: '45px', height: '45px' }} strokeWidth="3" />
                                    <span className="text-bodyMd font-medium text-text-secondary">
                                        Computing 2D morphological latent space and clustering tile embeddings...
                                    </span>
                                </div>
                            ) : imagingData && imagingData.points.length > 0 ? (
                                <div className="flex flex-col w-full">
                                    {/* Simple Text Header matching DotPlot/ViolinPlot */}
                                    <div className="mb-2 flex flex-row justify-center items-center gap-1">
                                        <h1 className="text-headingMd font-semibold text-text-primary">Selected:</h1>
                                        <h2 className="text-headingSm text-text-primary font-light text-wrap break-words">
                                            H&E Latent Space ({imagingData.n_clusters} Clusters,{' '}
                                            {imagingData.total_tiles.toLocaleString()} Subsampled Tiles)
                                        </h2>
                                    </div>

                                    <ImagingScatterPlot
                                        data={imagingData.points}
                                        clusters={imagingData.clusters}
                                        selectedClusterId={selectedClusterId}
                                        onSelectCluster={setSelectedClusterId}
                                        colorBy={imagingColorBy}
                                    />
                                </div>
                            ) : (
                                <div className="flex flex-1 justify-center items-center h-full min-h-[400px]">
                                    <p className="text-gray-400 font-medium">
                                        No pathology tile embeddings found for this dataset.
                                    </p>
                                </div>
                            )
                        ) : formattedPlotData && Object.keys(formattedPlotData).length > 0 ? (
                            visualization === 'Scatter Plot' ? (
                                <DotPlot
                                    data={formattedPlotData}
                                    treatment={layer === 'Treatment Response'}
                                    entityLabel={entityLabel}
                                    valueLabel={valueLabel}
                                />
                            ) : visualization === 'Heatmap' ? (
                                <Heatmap
                                    data={formattedPlotData}
                                    treatment={layer === 'Treatment Response'}
                                    entityLabel={entityLabel}
                                    valueLabel={valueLabel}
                                />
                            ) : (
                                <ViolinPlot
                                    data={formattedPlotData}
                                    layerName={layer.toString()}
                                    treatment={layer === 'Treatment Response'}
                                    entityLabel={entityLabel}
                                    valueLabel={valueLabel}
                                />
                            )
                        ) : (
                            <div className="flex flex-1 justify-center items-center h-full min-h-[400px]">
                                <p className="text-gray-400 font-medium">
                                    Please select{' '}
                                    {layer === 'Treatment Response' ? 'drugs' : `${entityLabel.toLowerCase()}s`} to
                                    display visualization
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Cluster Tile Exemplars Detail Panel */}
                    {layer === 'Pathology' && selectedClusterId !== null && imagingData && (
                        <ClusterTileDetail
                            cluster={imagingData.clusters.find(c => c.cluster_id === selectedClusterId) || null}
                            color={GENE_COLORS[selectedClusterId % GENE_COLORS.length]}
                            onClose={() => setSelectedClusterId(null)}
                        />
                    )}
                </div>
            </div>
        </div>
    );
};

export default Visualizations;
