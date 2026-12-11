const startBtn = document.getElementById("start-btn");
const stopBtn = document.getElementById("stop-btn");
const confidenceInput = document.getElementById("confidence");
const confidenceRange = document.getElementById("confidence-range");
const statusBox = document.getElementById("status");
const video = document.getElementById("video");
const placeholder = document.getElementById("placeholder");
const sourcePc = document.getElementById("source-pc");
const sourceXiao = document.getElementById("source-xiao");
const classList = document.getElementById("class-list");
const xiaoLinkText = document.getElementById("xiao-link");
const sheetNote = document.getElementById("sheet-note");
const wifiForm = document.getElementById("xiao-wifi");
const wifiSsid = document.getElementById("wifi-ssid");
const wifiPass = document.getElementById("wifi-pass");
const wifiBtn = document.getElementById("wifi-btn");
const wifiNote = document.getElementById("wifi-note");
const droneMap = document.getElementById("drone-map");
const droneCoord = document.getElementById("drone-coord");
const mapEmpty = document.getElementById("map-empty");
const droneForm = document.getElementById("drone-form");
const droneLat = document.getElementById("drone-lat");
const droneLng = document.getElementById("drone-lng");
const droneBtn = document.getElementById("drone-btn");
const droneNote = document.getElementById("drone-note");
let shownDrone = "";
const TAI_TONG = { lat: 22.417445, lng: 114.023785 };
const MAPS_KEY = "AIzaSyA4P0k_kY59L1yvHJMCKK__bY_RmXoGbEQ";
let taiTongMap = null;
let taiTongMarker = null;
let pendingDrone = null;
let currentDrone = { lat: TAI_TONG.lat, lng: TAI_TONG.lng };
let poleInfo = null;
const TAI_TONG_POLES = [
  { id: "001", risk: "medium", lat: 22.414006, lng: 114.023914, danger: false, reason: "地政總署 iB1000 電線杆 1810053104" },
  { id: "002", risk: "medium", lat: 22.414256, lng: 114.023847, danger: false, reason: "地政總署 iB1000 電線杆 1810053103" },
  { id: "003", risk: "medium", lat: 22.414444, lng: 114.022410, danger: false, reason: "地政總署 iB1000 電線杆 1104898321" },
  { id: "004", risk: "low", lat: 22.414679, lng: 114.021420, danger: false, reason: "地政總署 iB1000 電線杆 1104898241" },
  { id: "005", risk: "medium", lat: 22.414801, lng: 114.022726, danger: false, reason: "地政總署 iB1000 電線杆 1104898240" },
  { id: "006", risk: "low", lat: 22.414812, lng: 114.022215, danger: false, reason: "地政總署 iB1000 電線杆 1104898239" },
  { id: "007", risk: "medium", lat: 22.414924, lng: 114.023285, danger: false, reason: "地政總署 iB1000 電線杆 1104898238" },
  { id: "008", risk: "high", lat: 22.415121, lng: 114.025873, danger: false, reason: "地政總署 iB1000 電線杆 1104898236" },
  { id: "009", risk: "medium", lat: 22.415290, lng: 114.025810, danger: false, reason: "地政總署 iB1000 電線杆 1104898233" },
  { id: "010", risk: "low", lat: 22.415407, lng: 114.021874, danger: false, reason: "地政總署 iB1000 電線杆 1810057482" },
  { id: "011", risk: "medium", lat: 22.415460, lng: 114.024375, danger: false, reason: "地政總署 iB1000 電線杆 1104898231" },
  { id: "012", risk: "low", lat: 22.415533, lng: 114.022601, danger: false, reason: "地政總署 iB1000 電線杆 1104898230" },
  { id: "013", risk: "medium", lat: 22.415558, lng: 114.024692, danger: false, reason: "地政總署 iB1000 電線杆 1109896486" },
  { id: "014", risk: "low", lat: 22.415621, lng: 114.021852, danger: false, reason: "地政總署 iB1000 電線杆 1104898229" },
  { id: "015", risk: "low", lat: 22.415725, lng: 114.021298, danger: false, reason: "地政總署 iB1000 電線杆 1104898226" },
  { id: "016", risk: "low", lat: 22.415740, lng: 114.021994, danger: false, reason: "地政總署 iB1000 電線杆 1104898224" },
  { id: "017", risk: "high", lat: 22.415747, lng: 114.025477, danger: false, reason: "地政總署 iB1000 電線杆 1810081791" },
  { id: "018", risk: "medium", lat: 22.415800, lng: 114.024660, danger: false, reason: "地政總署 iB1000 電線杆 1104898223" },
  { id: "019", risk: "low", lat: 22.415808, lng: 114.022094, danger: false, reason: "地政總署 iB1000 電線杆 1810057481" },
  { id: "020", risk: "medium", lat: 22.415811, lng: 114.024645, danger: false, reason: "地政總署 iB1000 電線杆 1104898222" },
  { id: "021", risk: "low", lat: 22.415840, lng: 114.022087, danger: false, reason: "地政總署 iB1000 電線杆 1104898221" },
  { id: "022", risk: "low", lat: 22.415859, lng: 114.020676, danger: false, reason: "地政總署 iB1000 電線杆 1104898095" },
  { id: "023", risk: "medium", lat: 22.415905, lng: 114.025600, danger: false, reason: "地政總署 iB1000 電線杆 1810081790" },
  { id: "024", risk: "low", lat: 22.415942, lng: 114.022301, danger: false, reason: "地政總署 iB1000 電線杆 1810052365" },
  { id: "025", risk: "medium", lat: 22.415975, lng: 114.025506, danger: false, reason: "地政總署 iB1000 電線杆 1104898219" },
  { id: "026", risk: "medium", lat: 22.416006, lng: 114.025197, danger: false, reason: "地政總署 iB1000 電線杆 1810039624" },
  { id: "027", risk: "low", lat: 22.416016, lng: 114.020376, danger: false, reason: "地政總署 iB1000 電線杆 1104898088" },
  { id: "028", risk: "medium", lat: 22.416149, lng: 114.025291, danger: false, reason: "地政總署 iB1000 電線杆 1810081789" },
  { id: "029", risk: "medium", lat: 22.416221, lng: 114.023803, danger: false, reason: "地政總署 iB1000 電線杆 1109896447" },
  { id: "030", risk: "low", lat: 22.416302, lng: 114.022397, danger: false, reason: "地政總署 iB1000 電線杆 1104898211" },
  { id: "031", risk: "medium", lat: 22.416303, lng: 114.025043, danger: false, reason: "地政總署 iB1000 電線杆 1104898213" },
  { id: "032", risk: "low", lat: 22.416324, lng: 114.024332, danger: false, reason: "地政總署 iB1000 電線杆 1104898209" },
  { id: "033", risk: "low", lat: 22.416335, lng: 114.020779, danger: false, reason: "地政總署 iB1000 電線杆 1104898077" },
  { id: "034", risk: "low", lat: 22.416359, lng: 114.024191, danger: false, reason: "地政總署 iB1000 電線杆 1104898208" },
  { id: "035", risk: "low", lat: 22.416396, lng: 114.022514, danger: false, reason: "地政總署 iB1000 電線杆 1104898206" },
  { id: "036", risk: "low", lat: 22.416397, lng: 114.022496, danger: false, reason: "地政總署 iB1000 電線杆 1104898207" },
  { id: "037", risk: "low", lat: 22.416425, lng: 114.020460, danger: false, reason: "地政總署 iB1000 電線杆 1104898075" },
  { id: "038", risk: "high", lat: 22.416455, lng: 114.027351, danger: false, reason: "地政總署 iB1000 電線杆 1104898205" },
  { id: "039", risk: "low", lat: 22.416477, lng: 114.020825, danger: false, reason: "地政總署 iB1000 電線杆 1104898073" },
  { id: "040", risk: "low", lat: 22.416566, lng: 114.021481, danger: false, reason: "地政總署 iB1000 電線杆 1104898203" },
  { id: "041", risk: "low", lat: 22.416578, lng: 114.020676, danger: false, reason: "地政總署 iB1000 電線杆 1104898070" },
  { id: "042", risk: "low", lat: 22.416589, lng: 114.021177, danger: false, reason: "地政總署 iB1000 電線杆 1104898069" },
  { id: "043", risk: "low", lat: 22.416604, lng: 114.021496, danger: false, reason: "地政總署 iB1000 電線杆 1810082011" },
  { id: "044", risk: "medium", lat: 22.416698, lng: 114.027021, danger: false, reason: "地政總署 iB1000 電線杆 1104898200" },
  { id: "045", risk: "low", lat: 22.416705, lng: 114.021993, danger: false, reason: "地政總署 iB1000 電線杆 1109896304" },
  { id: "046", risk: "medium", lat: 22.416729, lng: 114.024499, danger: false, reason: "地政總署 iB1000 電線杆 1104898198" },
  { id: "047", risk: "low", lat: 22.416789, lng: 114.023863, danger: false, reason: "地政總署 iB1000 電線杆 1104898197" },
  { id: "048", risk: "low", lat: 22.416853, lng: 114.022642, danger: false, reason: "地政總署 iB1000 電線杆 1109896589" },
  { id: "049", risk: "medium", lat: 22.416859, lng: 114.027467, danger: false, reason: "地政總署 iB1000 電線杆 1810094687" },
  { id: "050", risk: "medium", lat: 22.416908, lng: 114.026798, danger: false, reason: "地政總署 iB1000 電線杆 1109896235" },
  { id: "051", risk: "low", lat: 22.416959, lng: 114.022595, danger: false, reason: "地政總署 iB1000 電線杆 1810081913" },
  { id: "052", risk: "medium", lat: 22.417039, lng: 114.027391, danger: false, reason: "地政總署 iB1000 電線杆 1810081781" },
  { id: "053", risk: "medium", lat: 22.417053, lng: 114.027260, danger: false, reason: "地政總署 iB1000 電線杆 1810081780" },
  { id: "054", risk: "low", lat: 22.417096, lng: 114.022723, danger: false, reason: "地政總署 iB1000 電線杆 1810081911" },
  { id: "055", risk: "low", lat: 22.417123, lng: 114.022559, danger: false, reason: "地政總署 iB1000 電線杆 1810081912" },
  { id: "056", risk: "medium", lat: 22.417161, lng: 114.025537, danger: false, reason: "地政總署 iB1000 電線杆 1810081628" },
  { id: "057", risk: "low", lat: 22.417169, lng: 114.021809, danger: false, reason: "地政總署 iB1000 電線杆 1109896009" },
  { id: "058", risk: "medium", lat: 22.417171, lng: 114.026887, danger: false, reason: "地政總署 iB1000 電線杆 1810081629" },
  { id: "059", risk: "low", lat: 22.417370, lng: 114.019990, danger: false, reason: "地政總署 iB1000 電線杆 1910218435" },
  { id: "060", risk: "low", lat: 22.417390, lng: 114.023569, danger: false, reason: "地政總署 iB1000 電線杆 1109896522" },
  { id: "061", risk: "low", lat: 22.417541, lng: 114.020275, danger: false, reason: "地政總署 iB1000 電線杆 1104898046" },
  { id: "062", risk: "low", lat: 22.417542, lng: 114.021910, danger: false, reason: "地政總署 iB1000 電線杆 1104898182" },
  { id: "063", risk: "low", lat: 22.417629, lng: 114.023348, danger: false, reason: "地政總署 iB1000 電線杆 1104898181" },
  { id: "064", risk: "medium", lat: 22.417633, lng: 114.027217, danger: false, reason: "地政總署 iB1000 電線杆 1104898180" },
  { id: "065", risk: "high", lat: 22.417656, lng: 114.025937, danger: false, reason: "地政總署 iB1000 電線杆 1810081623" },
  { id: "066", risk: "high", lat: 22.417737, lng: 114.026641, danger: false, reason: "地政總署 iB1000 電線杆 1109896387" },
  { id: "067", risk: "medium", lat: 22.417755, lng: 114.027016, danger: false, reason: "地政總署 iB1000 電線杆 1109896435" },
  { id: "068", risk: "low", lat: 22.417828, lng: 114.023188, danger: false, reason: "地政總署 iB1000 電線杆 1810087365" },
  { id: "069", risk: "low", lat: 22.417835, lng: 114.023468, danger: false, reason: "地政總署 iB1000 電線杆 1104898177" },
  { id: "070", risk: "high", lat: 22.417840, lng: 114.025954, danger: false, reason: "地政總署 iB1000 電線杆 1810081624" },
  { id: "071", risk: "low", lat: 22.417890, lng: 114.024819, danger: false, reason: "地政總署 iB1000 電線杆 1104898175" },
  { id: "072", risk: "medium", lat: 22.417908, lng: 114.026180, danger: false, reason: "地政總署 iB1000 電線杆 1104898174" },
  { id: "073", risk: "low", lat: 22.417915, lng: 114.021008, danger: false, reason: "地政總署 iB1000 電線杆 1104898040" },
  { id: "074", risk: "medium", lat: 22.417993, lng: 114.025168, danger: false, reason: "地政總署 iB1000 電線杆 1104898173" },
  { id: "075", risk: "low", lat: 22.418006, lng: 114.021787, danger: false, reason: "地政總署 iB1000 電線杆 1104898171" },
  { id: "076", risk: "low", lat: 22.418070, lng: 114.023697, danger: false, reason: "地政總署 iB1000 電線杆 1104898168" },
  { id: "077", risk: "low", lat: 22.418202, lng: 114.021813, danger: false, reason: "地政總署 iB1000 電線杆 1104898167" },
  { id: "078", risk: "low", lat: 22.418269, lng: 114.020965, danger: false, reason: "地政總署 iB1000 電線杆 1104898037" },
  { id: "079", risk: "low", lat: 22.418314, lng: 114.021484, danger: false, reason: "地政總署 iB1000 電線杆 1104898166" },
  { id: "080", risk: "low", lat: 22.418349, lng: 114.023763, danger: false, reason: "地政總署 iB1000 電線杆 1104898164" },
  { id: "081", risk: "medium", lat: 22.418350, lng: 114.026750, danger: false, reason: "地政總署 iB1000 電線杆 1104898165" },
  { id: "082", risk: "low", lat: 22.418392, lng: 114.021225, danger: false, reason: "地政總署 iB1000 電線杆 1104898032" },
  { id: "083", risk: "low", lat: 22.418433, lng: 114.020679, danger: false, reason: "地政總署 iB1000 電線杆 1104898035" },
  { id: "084", risk: "low", lat: 22.418492, lng: 114.024616, danger: false, reason: "地政總署 iB1000 電線杆 1104898163" },
  { id: "085", risk: "medium", lat: 22.418492, lng: 114.026379, danger: false, reason: "地政總署 iB1000 電線杆 1109895961" },
  { id: "086", risk: "low", lat: 22.418503, lng: 114.025114, danger: false, reason: "地政總署 iB1000 電線杆 1104898162" },
  { id: "087", risk: "low", lat: 22.418512, lng: 114.022318, danger: false, reason: "地政總署 iB1000 電線杆 1104898161" },
  { id: "088", risk: "low", lat: 22.418615, lng: 114.021130, danger: false, reason: "地政總署 iB1000 電線杆 1109896216" },
  { id: "089", risk: "medium", lat: 22.418635, lng: 114.026686, danger: false, reason: "地政總署 iB1000 電線杆 1104898159" },
  { id: "090", risk: "low", lat: 22.418672, lng: 114.020369, danger: false, reason: "地政總署 iB1000 電線杆 1104898031" },
  { id: "091", risk: "medium", lat: 22.418706, lng: 114.026332, danger: false, reason: "地政總署 iB1000 電線杆 1104898158" },
  { id: "092", risk: "low", lat: 22.418747, lng: 114.020841, danger: false, reason: "地政總署 iB1000 電線杆 1104898030" },
  { id: "093", risk: "low", lat: 22.418747, lng: 114.022143, danger: false, reason: "地政總署 iB1000 電線杆 1104898157" },
  { id: "094", risk: "low", lat: 22.418783, lng: 114.022030, danger: false, reason: "地政總署 iB1000 電線杆 1104898156" },
  { id: "095", risk: "low", lat: 22.418786, lng: 114.020774, danger: false, reason: "地政總署 iB1000 電線杆 1104898028" },
  { id: "096", risk: "low", lat: 22.418862, lng: 114.024109, danger: false, reason: "地政總署 iB1000 電線杆 1104898155" },
  { id: "097", risk: "low", lat: 22.418936, lng: 114.026010, danger: false, reason: "地政總署 iB1000 電線杆 1104898154" },
  { id: "098", risk: "low", lat: 22.418972, lng: 114.022754, danger: false, reason: "地政總署 iB1000 電線杆 1104898153" },
  { id: "099", risk: "low", lat: 22.418974, lng: 114.021005, danger: false, reason: "地政總署 iB1000 電線杆 1104898024" },
  { id: "100", risk: "low", lat: 22.419007, lng: 114.025873, danger: false, reason: "地政總署 iB1000 電線杆 1810081787" },
  { id: "101", risk: "low", lat: 22.419110, lng: 114.025762, danger: false, reason: "地政總署 iB1000 電線杆 1104898152" },
  { id: "102", risk: "low", lat: 22.419131, lng: 114.020717, danger: false, reason: "地政總署 iB1000 電線杆 1104898022" },
  { id: "103", risk: "high", lat: 22.419241, lng: 114.026610, danger: false, reason: "地政總署 iB1000 電線杆 1810081788" },
  { id: "104", risk: "low", lat: 22.419297, lng: 114.025335, danger: false, reason: "地政總署 iB1000 電線杆 1104898151" },
  { id: "105", risk: "high", lat: 22.419400, lng: 114.026452, danger: false, reason: "地政總署 iB1000 電線杆 1104898150" },
  { id: "106", risk: "low", lat: 22.419431, lng: 114.024783, danger: false, reason: "地政總署 iB1000 電線杆 1104898149" },
  { id: "107", risk: "low", lat: 22.419451, lng: 114.025017, danger: false, reason: "地政總署 iB1000 電線杆 1104898148" },
  { id: "108", risk: "low", lat: 22.419462, lng: 114.021312, danger: false, reason: "地政總署 iB1000 電線杆 1104898147" },
  { id: "109", risk: "low", lat: 22.419476, lng: 114.022277, danger: false, reason: "地政總署 iB1000 電線杆 1104898146" },
  { id: "110", risk: "low", lat: 22.419478, lng: 114.024406, danger: false, reason: "地政總署 iB1000 電線杆 1109896025" },
  { id: "111", risk: "low", lat: 22.419481, lng: 114.020609, danger: false, reason: "地政總署 iB1000 電線杆 1104898013" },
  { id: "112", risk: "low", lat: 22.419527, lng: 114.025100, danger: false, reason: "地政總署 iB1000 電線杆 1104898145" },
  { id: "113", risk: "low", lat: 22.419632, lng: 114.024030, danger: false, reason: "地政總署 iB1000 電線杆 1104898143" },
  { id: "114", risk: "low", lat: 22.419654, lng: 114.022460, danger: false, reason: "地政總署 iB1000 電線杆 1104898142" },
  { id: "115", risk: "low", lat: 22.419683, lng: 114.025554, danger: false, reason: "地政總署 iB1000 電線杆 1104898141" },
  { id: "116", risk: "low", lat: 22.419738, lng: 114.023786, danger: false, reason: "地政總署 iB1000 電線杆 1104898140" },
  { id: "117", risk: "low", lat: 22.419786, lng: 114.021914, danger: false, reason: "地政總署 iB1000 電線杆 1104898138" },
  { id: "118", risk: "low", lat: 22.419847, lng: 114.022304, danger: false, reason: "地政總署 iB1000 電線杆 1104898137" },
  { id: "119", risk: "low", lat: 22.419871, lng: 114.024940, danger: false, reason: "地政總署 iB1000 電線杆 1104898136" },
  { id: "120", risk: "low", lat: 22.419878, lng: 114.023418, danger: false, reason: "地政總署 iB1000 電線杆 1104898135" },
  { id: "121", risk: "low", lat: 22.419906, lng: 114.024636, danger: false, reason: "地政總署 iB1000 電線杆 1104898134" },
  { id: "122", risk: "low", lat: 22.419923, lng: 114.022724, danger: false, reason: "地政總署 iB1000 電線杆 1104898133" },
  { id: "123", risk: "low", lat: 22.419973, lng: 114.025006, danger: false, reason: "地政總署 iB1000 電線杆 1104898132" },
  { id: "124", risk: "medium", lat: 22.420003, lng: 114.026377, danger: false, reason: "地政總署 iB1000 電線杆 1104898131" },
  { id: "125", risk: "low", lat: 22.420048, lng: 114.023112, danger: false, reason: "地政總署 iB1000 電線杆 1104898130" },
  { id: "126", risk: "low", lat: 22.420056, lng: 114.025038, danger: false, reason: "地政總署 iB1000 電線杆 1104898129" },
  { id: "127", risk: "low", lat: 22.420153, lng: 114.023792, danger: false, reason: "地政總署 iB1000 電線杆 1810086798" },
  { id: "128", risk: "low", lat: 22.420376, lng: 114.023646, danger: false, reason: "地政總署 iB1000 電線杆 1104897405" },
  { id: "129", risk: "low", lat: 22.420434, lng: 114.025429, danger: false, reason: "地政總署 iB1000 電線杆 1104897404" },
  { id: "130", risk: "low", lat: 22.420508, lng: 114.025142, danger: false, reason: "地政總署 iB1000 電線杆 1104897403" },
  { id: "131", risk: "low", lat: 22.420631, lng: 114.022197, danger: false, reason: "地政總署 iB1000 電線杆 1104897402" },
  { id: "132", risk: "low", lat: 22.420634, lng: 114.023827, danger: false, reason: "地政總署 iB1000 電線杆 1104897401" },
  { id: "133", risk: "low", lat: 22.420842, lng: 114.023915, danger: false, reason: "地政總署 iB1000 電線杆 1104897397" },
];
const DANGER_PLACES = [];

const TAI_TONG_TOWERS = [
  {
    id: "A",
    lat: 22.413728,
    lng: 114.024608,
    bearing: "南",
    meters: 422,
    near: "大棠山道",
    street: { pano: "18O1EpsriILVhNy9BbpKhA", lat: 22.413635, lng: 114.024788, heading: 310, pitch: 22, fov: 80 },
  },
  {
    id: "B",
    lat: 22.414941,
    lng: 114.027270,
    bearing: "東南",
    meters: 454,
    near: "大棠山道",
    street: { pano: "KmzHvy6VRXiz38g2uDQH6Q", lat: 22.417073, lng: 114.026061, heading: 150, pitch: 11, fov: 35 },
  },
  {
    id: "C",
    lat: 22.413829,
    lng: 114.019578,
    bearing: "西南",
    meters: 590,
    near: "黃泥墩村路",
    street: { pano: "GBboeIG_K0Gn2y81Mspvaw", lat: 22.41334, lng: 114.018706, heading: 64, pitch: 14, fov: 45 },
  },
  {
    id: "D",
    lat: 22.417054,
    lng: 114.030057,
    bearing: "東",
    meters: 646,
    near: "大棠山道以東",
    street: { pano: "KmzHvy6VRXiz38g2uDQH6Q", lat: 22.417073, lng: 114.026061, heading: 93, pitch: 7, fov: 40 },
  },
];
window.SMARTPOLE_MAP = {
  name: "大棠村",
  center: { lat: TAI_TONG.lat, lng: TAI_TONG.lng },
  poles: TAI_TONG_POLES.map((pole) => ({
    id: pole.id,
    lat: pole.lat,
    lng: pole.lng,
  })),
};
const linkUsb = document.getElementById("link-usb");
const linkWifi = document.getElementById("link-wifi");

const MODEL_ERROR = "Model not found. Please put best.pt in model folder.";
const CAMERA_ERROR = "電腦鏡頭打不開。請確認鏡頭已接上。";
const XIAO_ERROR = "看不到 XIAO 畫面。請確認 USB 已插好，然後再選一次 XIAO 鏡頭。";

let streaming = false;
let source = "pc";
let xiaoLink = "usb";
let linkPinned = false;
let restartTimer = 0;
let healthTimer = 0;

function linkSentence(link) {
  if (link === "wifi") {
    return "XIAO 鏡頭：Wi-Fi 連接。";
  }
  if (link === "usb") {
    return "XIAO 鏡頭：USB 連接。";
  }
  if (link === "plugged") {
    return "XIAO 鏡頭：USB 已插上，尚未開啟。";
  }
  return "XIAO 鏡頭：尚未連接。";
}

function paintLink(next) {
  xiaoLink = next === "wifi" ? "wifi" : "usb";
  linkUsb.classList.toggle("active", xiaoLink === "usb");
  linkWifi.classList.toggle("active", xiaoLink === "wifi");
  wifiForm.hidden = xiaoLink !== "wifi";
}

function showDrone(lat, lng) {
  if (lat == null || lng == null || lat === "" || lng === "") {
    return;
  }
  const latitude = Number(lat);
  const longitude = Number(lng);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return;
  }
  const key = `${latitude.toFixed(6)},${longitude.toFixed(6)}`;
  const position = { lat: latitude, lng: longitude };
  currentDrone = position;
  const nearTaiTong = Math.abs(latitude - TAI_TONG.lat) < 0.01 && Math.abs(longitude - TAI_TONG.lng) < 0.01;
  droneCoord.textContent = `${nearTaiTong ? "大棠村" : "無人機"} ${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
  if (shownDrone === key && taiTongMarker) {
    return;
  }
  shownDrone = key;
  if (!taiTongMap || !taiTongMarker) {
    pendingDrone = position;
    return;
  }
  taiTongMarker.setPosition(position);
  taiTongMarker.setTitle(`偵測位置 ${key}`);
  taiTongMap.panTo(position);
  mapEmpty.hidden = true;
}

function initTaiTongMap() {
  if (!droneMap || !window.google || !google.maps) {
    console.warn("Google 地圖尚未就緒");
    return;
  }
  const start = pendingDrone || TAI_TONG;
  taiTongMap = new google.maps.Map(droneMap, {
    center: start,
    zoom: 18,
    mapTypeId: "hybrid",
    gestureHandling: "greedy",
    streetViewControl: false,
  });
  taiTongMarker = new google.maps.Marker({
    position: start,
    map: taiTongMap,
    title: "無人機",
    icon: droneIcon(),
    zIndex: 20,
  });
  poleInfo = new google.maps.InfoWindow();
  placeTaiTongPoles();
  mapEmpty.hidden = true;
  if (!shownDrone) {
    const key = `${start.lat.toFixed(6)},${start.lng.toFixed(6)}`;
    shownDrone = key;
    droneCoord.textContent = `大棠村 ${start.lat.toFixed(6)}, ${start.lng.toFixed(6)}`;
  }
  if (pendingDrone) {
    const queued = pendingDrone;
    pendingDrone = null;
    shownDrone = "";
    showDrone(queued.lat, queued.lng);
  }
}

function droneIcon() {
  return {
    path: google.maps.SymbolPath.CIRCLE,
    scale: 8,
    fillColor: "#3aa0ff",
    fillOpacity: 1,
    strokeColor: "#ffffff",
    strokeWeight: 2,
  };
}

const POLE_RISK_COLOR = { low: "#3dff7a", medium: "#ffe14a", high: "#e23d3d" };

function poleTitle(pole) {
  if (pole.liveCaption) {
    return pole.liveCaption;
  }
  if (pole.risk === "high") {
    return `有問題 ${pole.id}`;
  }
  if (pole.risk === "medium") {
    return `留意 ${pole.id}`;
  }
  return `電線桿 ${pole.id}`;
}

function poleIcon(danger) {
  return {
    path: google.maps.SymbolPath.CIRCLE,
    scale: danger ? 9 : 7,
    fillColor: danger ? "#ff2d2d" : "#3dff7a",
    fillOpacity: 1,
    strokeColor: "#ffffff",
    strokeWeight: 2,
  };
}

function poleRiskIcon(pole) {
  const risk = pole.risk || "low";
  const live = Boolean(pole.live || pole.danger);
  return {
    path: google.maps.SymbolPath.CIRCLE,
    scale: risk === "high" || live ? 9 : risk === "medium" ? 8 : 7,
    fillColor: live ? "#ff2d2d" : (POLE_RISK_COLOR[risk] || POLE_RISK_COLOR.low),
    fillOpacity: 1,
    strokeColor: "#ffffff",
    strokeWeight: 2,
  };
}

function poleDistance(pole) {
  const lat = pole.lat - currentDrone.lat;
  const lng = pole.lng - currentDrone.lng;
  return lat * lat + lng * lng;
}

function headingToward(from, to) {
  const lat1 = from.lat * Math.PI / 180;
  const lat2 = to.lat * Math.PI / 180;
  const delta = (to.lng - from.lng) * Math.PI / 180;
  const y = Math.sin(delta) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(delta);
  return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
}

function isRoadPano(data) {
  return Boolean(
    data
    && data.location
    && data.location.latLng
    && data.location.pano
    && Array.isArray(data.links)
    && data.links.length > 0
    && typeof data.copyright === "string"
    && data.copyright.includes("Google")
  );
}

function findRoadPano(pole, done) {
  if (!window.google || !google.maps) {
    done(null);
    return;
  }
  const service = new google.maps.StreetViewService();
  const points = [{ lat: pole.lat, lng: pole.lng }];
  [70, 140].forEach((meters) => {
    for (let step = 0; step < 8; step += 1) {
      const bearing = step * Math.PI / 4;
      points.push({
        lat: pole.lat + (Math.cos(bearing) * meters) / 111320,
        lng: pole.lng + (Math.sin(bearing) * meters) / (111320 * Math.cos(pole.lat * Math.PI / 180)),
      });
    }
  });
  let pending = points.length;
  let best = null;
  let bestDistance = Infinity;
  points.forEach((point) => {
    service.getPanorama({
      location: point,
      radius: 40,
      source: google.maps.StreetViewSource.OUTDOOR,
      preference: google.maps.StreetViewPreference.NEAREST,
    }, (data, status) => {
      if (status === "OK" && isRoadPano(data)) {
        const panoPos = {
          lat: data.location.latLng.lat(),
          lng: data.location.latLng.lng(),
        };
        const north = (panoPos.lat - pole.lat) * 111320;
        const east = (panoPos.lng - pole.lng) * 111320 * Math.cos(pole.lat * Math.PI / 180);
        const distance = Math.hypot(north, east);
        if (distance < bestDistance) {
          bestDistance = distance;
          best = { data, panoPos };
        }
      }
      pending -= 1;
      if (pending === 0) {
        done(best);
      }
    });
  });
}

let streetToken = 0;

function streetEmbedUrl(pano, lat, lng, heading, pitch = 5, fov = 80) {
  return "https://www.google.com/maps/embed?pb="
    + "!4v1710000000000!6m8!1m7"
    + `!1s${pano}`
    + `!2m2!1d${lat}!2d${lng}`
    + `!3f${heading}!4f${pitch}!5f${fov}`;
}

function syncStreetFrame() {
  const view = document.getElementById("street-frame");
  const open = Boolean(view && !view.hidden);
  document.querySelector(".map-frame")?.classList.toggle("street-open", open);
  const back = document.getElementById("street-back");
  if (back) {
    back.hidden = !open;
  }
}

function hideStreetFrame() {
  streetToken += 1;
  const view = document.getElementById("street-frame");
  if (view) {
    view.hidden = true;
    view.removeAttribute("src");
  }
  syncStreetFrame();
}

function showTowerStreet(tower) {
  streetToken += 1;
  if (poleInfo) {
    poleInfo.close();
  }
  const view = document.getElementById("street-frame");
  const shot = tower.street;
  if (!view || !shot) {
    return;
  }
  view.title = `電塔 ${tower.id} 的街景`;
  view.src = streetEmbedUrl(
    shot.pano,
    shot.lat.toFixed(6),
    shot.lng.toFixed(6),
    shot.heading,
    shot.pitch,
    shot.fov
  );
  view.hidden = false;
  syncStreetFrame();
}

function showPoleStreet(pole) {
  const token = ++streetToken;
  if (poleInfo) {
    poleInfo.close();
  }
  findRoadPano(pole, (best) => {
    if (token !== streetToken || !best) {
      return;
    }
    const view = document.getElementById("street-frame");
    if (!view) {
      return;
    }
    const heading = Math.round(headingToward(best.panoPos, pole));
    view.src = streetEmbedUrl(
      best.data.location.pano,
      best.panoPos.lat.toFixed(6),
      best.panoPos.lng.toFixed(6),
      heading
    );
    view.hidden = false;
    syncStreetFrame();
  });
}

function openPoleInfo(pole) {
  if (!poleInfo || !taiTongMap) {
    return;
  }
  const title = poleTitle(pole);
  const linkId = `pole-street-${pole.id}`;
  poleInfo.setContent(
    `<div style="color:#17200a;font-family:Microsoft JhengHei,sans-serif;line-height:1.45">`
    + `<strong>${title}</strong><br>${pole.reason}<br>${pole.lat.toFixed(6)}, ${pole.lng.toFixed(6)}`
    + `<br><button type="button" id="${linkId}" style="margin-top:8px;padding:6px 10px;border:0;border-radius:4px;background:#1c8c3a;color:#ffffff;font:inherit;font-weight:700;cursor:pointer">到這支的街景</button>`
    + `</div>`
  );
  poleInfo.setPosition({ lat: pole.lat, lng: pole.lng });
  poleInfo.open(taiTongMap);
  google.maps.event.addListenerOnce(poleInfo, "domready", () => {
    const button = document.getElementById(linkId);
    if (!button) {
      return;
    }
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      showPoleStreet(pole);
    });
  });
}

function placeTaiTongPoles() {
  class PoleTag extends google.maps.OverlayView {
    constructor(pole) {
      super();
      this.pole = pole;
      this.position = new google.maps.LatLng(pole.lat, pole.lng);
      this.div = null;
    }

    onAdd() {
      const button = document.createElement("button");
      button.type = "button";
      button.className = this.labelClass();
      button.textContent = this.caption();
      button.addEventListener("click", (event) => {
        event.stopPropagation();
        openPoleInfo(this.pole);
      });
      this.div = button;
      this.getPanes().overlayMouseTarget.appendChild(button);
    }

    caption() {
      return poleTitle(this.pole);
    }

    labelClass() {
      return this.pole.risk === "high" && !this.pole.live
        ? "pole-map-label problem"
        : "pole-map-label";
    }

    draw() {
      if (!this.div) {
        return;
      }
      const point = this.getProjection().fromLatLngToDivPixel(this.position);
      if (!point) {
        return;
      }
      this.div.style.left = `${point.x}px`;
      this.div.style.top = `${point.y}px`;
      this.div.className = this.labelClass();
      this.div.textContent = this.caption();
      this.div.title = `${this.caption()} · ${this.pole.reason}`;
    }

    onRemove() {
      if (this.div) {
        this.div.remove();
      }
      this.div = null;
    }
  }

  TAI_TONG_POLES.forEach((pole) => {
    pole.live = false;
    pole.liveCaption = "";
    pole.marker = new google.maps.Marker({
      position: { lat: pole.lat, lng: pole.lng },
      map: taiTongMap,
      icon: poleRiskIcon(pole),
      title: poleTitle(pole),
      zIndex: pole.risk === "high" ? 5 : 2,
    });
    pole.marker.addListener("click", () => openPoleInfo(pole));
    pole.tagClass = PoleTag;
    if (pole.risk === "high") {
      pole.tag = new PoleTag(pole);
      pole.tag.setMap(taiTongMap);
    }
  });
  placeDangerLabels();
  placeTowerBearings();
  fitVillageMap();
  google.maps.event.addListenerOnce(taiTongMap, "idle", () => {
    window.setTimeout(fitVillageMap, 80);
  });
}

function fitVillageMap() {
  if (!taiTongMap) {
    return;
  }
  google.maps.event.trigger(taiTongMap, "resize");
  const bounds = new google.maps.LatLngBounds();
  TAI_TONG_POLES.forEach((pole) => bounds.extend({ lat: pole.lat, lng: pole.lng }));
  taiTongMap.fitBounds(bounds, 36);
}

function placeDangerLabels() {
  class PlaceTag extends google.maps.OverlayView {
    constructor(place) {
      super();
      this.place = place;
      this.position = new google.maps.LatLng(place.lat, place.lng);
      this.div = null;
    }

    onAdd() {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "place-danger-label";
      button.textContent = `${this.place.name} ${this.place.en} · 有危險`;
      button.addEventListener("click", (event) => {
        event.stopPropagation();
        openPlaceInfo(this.place);
      });
      this.div = button;
      this.getPanes().overlayMouseTarget.appendChild(button);
    }

    draw() {
      if (!this.div) {
        return;
      }
      const point = this.getProjection().fromLatLngToDivPixel(this.position);
      if (!point) {
        return;
      }
      this.div.style.left = `${point.x}px`;
      this.div.style.top = `${point.y}px`;
    }

    onRemove() {
      if (this.div) {
        this.div.remove();
      }
      this.div = null;
    }
  }

  DANGER_PLACES.forEach((place) => {
    if (!place.danger) {
      return;
    }
    const marker = new google.maps.Marker({
      position: { lat: place.lat, lng: place.lng },
      map: taiTongMap,
      icon: poleIcon(true),
      title: `${place.name} ${place.en} 有危險`,
      zIndex: 8,
    });
    marker.addListener("click", () => openPlaceInfo(place));
    const tag = new PlaceTag(place);
    tag.setMap(taiTongMap);
  });
}

function placeTowerBearings() {
  class TowerTag extends google.maps.OverlayView {
    constructor(tower) {
      super();
      this.tower = tower;
      this.position = new google.maps.LatLng(tower.lat, tower.lng);
      this.div = null;
    }

    onAdd() {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "tower-bearing-label";
      button.textContent = `電塔 ${this.tower.id} · 村心${this.tower.bearing}方 ${this.tower.meters}米`;
      button.addEventListener("click", (event) => {
        event.stopPropagation();
        openTowerInfo(this.tower);
      });
      this.div = button;
      this.getPanes().overlayMouseTarget.appendChild(button);
    }

    draw() {
      if (!this.div) {
        return;
      }
      const point = this.getProjection().fromLatLngToDivPixel(this.position);
      if (!point) {
        return;
      }
      this.div.style.left = `${point.x}px`;
      this.div.style.top = `${point.y}px`;
    }

    onRemove() {
      if (this.div) {
        this.div.remove();
      }
      this.div = null;
    }
  }

  TAI_TONG_TOWERS.forEach((tower) => {
    const marker = new google.maps.Marker({
      position: { lat: tower.lat, lng: tower.lng },
      map: taiTongMap,
      title: `電塔 ${tower.id} · 村心${tower.bearing}方 ${tower.meters}米`,
      zIndex: 6,
      icon: {
        path: google.maps.SymbolPath.CIRCLE,
        scale: 7,
        fillColor: "#ffe14a",
        fillOpacity: 1,
        strokeColor: "#17200a",
        strokeWeight: 2,
      },
    });
    marker.addListener("click", () => openTowerInfo(tower));
    new TowerTag(tower).setMap(taiTongMap);
  });
}

function openTowerInfo(tower) {
  if (!poleInfo || !taiTongMap) {
    return;
  }
  const linkId = `tower-street-${tower.id}`;
  poleInfo.setContent(
    `<div style="color:#17200a;font-family:Microsoft JhengHei,sans-serif;line-height:1.45">`
    + `<strong>電塔 ${tower.id}</strong><br>`
    + `大棠村村心${tower.bearing}方 ${tower.meters} 米<br>`
    + `${tower.lat.toFixed(6)}, ${tower.lng.toFixed(6)}<br>`
    + `靠近${tower.near}<br>400kV 高壓電塔`
    + `<br><button type="button" id="${linkId}" style="margin-top:8px;padding:6px 10px;border:0;border-radius:4px;background:#1c8c3a;color:#ffffff;font:inherit;font-weight:700;cursor:pointer">查看這個電塔</button>`
    + `</div>`
  );
  poleInfo.setPosition({ lat: tower.lat, lng: tower.lng });
  poleInfo.open(taiTongMap);
  google.maps.event.addListenerOnce(poleInfo, "domready", () => {
    const button = document.getElementById(linkId);
    if (!button) {
      return;
    }
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      showTowerStreet(tower);
    });
  });
}

function openPlaceInfo(place) {
  if (!poleInfo || !taiTongMap) {
    return;
  }
  poleInfo.setContent(
    `<div style="color:#17200a;font-family:Microsoft JhengHei,sans-serif;line-height:1.45">`
    + `<strong>${place.name} · 有危險</strong><br>${place.en}<br>${place.reason}`
    + `</div>`
  );
  poleInfo.setPosition({ lat: place.lat, lng: place.lng });
  poleInfo.open(taiTongMap);
}

function syncPoleLabels() {
  TAI_TONG_POLES.forEach((pole) => {
    if (!pole.marker) {
      return;
    }
    const marked = Boolean(pole.danger || pole.live || pole.risk === "high");
    pole.marker.setIcon(poleRiskIcon(pole));
    pole.marker.setZIndex(pole.risk === "high" || pole.live ? 5 : 2);
    pole.marker.setTitle(poleTitle(pole));
    if (marked && !pole.tag && pole.tagClass) {
      pole.tag = new pole.tagClass(pole);
      pole.tag.setMap(taiTongMap);
    } else if (!marked && pole.tag) {
      pole.tag.setMap(null);
      pole.tag = null;
    } else if (pole.tag) {
      pole.tag.draw();
    }
  });
}

function applyLivePoles(dangerMarks) {
  const ranked = [...TAI_TONG_POLES].sort((a, b) => poleDistance(a) - poleDistance(b));
  TAI_TONG_POLES.forEach((pole) => {
    pole.live = false;
    pole.liveCaption = "";
  });
  dangerMarks.forEach((mark, index) => {
    const pole = ranked[index];
    if (!pole) {
      return;
    }
    pole.live = true;
    pole.liveCaption = mark.caption || `危險電線桿 ${pole.id}`;
  });
  syncPoleLabels();
}

function clearLivePoles() {
  const hadLive = TAI_TONG_POLES.some((pole) => pole.live);
  if (!hadLive) {
    return;
  }
  TAI_TONG_POLES.forEach((pole) => {
    pole.live = false;
    pole.liveCaption = "";
  });
  syncPoleLabels();
}

window.initTaiTongMap = initTaiTongMap;
window.gm_authFailure = () => {
  mapEmpty.hidden = false;
  mapEmpty.textContent = "Google 地圖金鑰無法開啟。請啟用 Maps JavaScript API，並允許 http://127.0.0.1:8000。";
};

function setStatus(message, isError) {
  statusBox.textContent = message;
  statusBox.classList.toggle("error", Boolean(isError));
}

function currentConfidence() {
  const value = Number(confidenceInput.value);
  if (!Number.isFinite(value)) {
    return 0.25;
  }
  return Math.min(0.99, Math.max(0.01, value));
}

function syncConfidence(source) {
  const value = source === confidenceRange
    ? Number(confidenceRange.value)
    : currentConfidence();
  const text = value.toFixed(2);
  confidenceInput.value = text;
  confidenceRange.value = text;
}

function startStream() {
  const conf = currentConfidence();
  confidenceInput.value = conf.toFixed(2);
  streaming = true;
  placeholder.hidden = true;
  video.hidden = false;
  const link = source === "xiao" ? `&link=${xiaoLink}` : "";
  video.src = `/video_feed?conf=${conf.toFixed(2)}&source=${source}${link}&t=${Date.now()}`;
  startBtn.disabled = true;
  stopBtn.disabled = false;
  setStatus("正在開啟攝像頭...");
  clearInterval(healthTimer);
  healthTimer = setInterval(refreshHealth, 1000);
}

function stopStream() {
  streaming = false;
  clearTimeout(restartTimer);
  video.src = "";
  video.removeAttribute("src");
  video.hidden = true;
  placeholder.hidden = false;
  placeholder.textContent = "按「開始攝像頭」";
  startBtn.disabled = false;
  stopBtn.disabled = true;
  clearInterval(healthTimer);
  setStatus("已停止");
  fetch("/video_feed?stop=1").catch(() => {});
}

async function refreshHealth() {
  try {
    const response = await fetch("/health");
    if (!response.ok) {
      throw new Error("health failed");
    }
    const data = await response.json();
    if (Array.isArray(data.classes) && data.classes.length) {
      classList.textContent = data.classes.join(" · ");
    }
    if (data.drone) {
      showDrone(data.drone.lat, data.drone.lng);
    }
    if (sheetNote && data.sheet && data.sheet.message) {
      sheetNote.textContent = data.sheet.message;
    }
    if (data.camera_link) {
      xiaoLinkText.textContent = linkSentence(data.camera_link);
      if (!linkPinned && streaming && data.camera_source === "xiao" && (data.camera_link === "usb" || data.camera_link === "wifi")) {
        paintLink(data.camera_link);
      }
    }
    if (data.model_message) {
      setStatus(data.model_message, true);
      placeholder.textContent = MODEL_ERROR;
      startBtn.disabled = true;
      return data;
    }
    if (streaming) {
      if (data.camera_message) {
        setStatus(data.camera_message, true);
        placeholder.hidden = true;
      } else if (data.camera_open) {
        const summary = data.summary || {};
        const name = data.camera_label || (source === "xiao" ? "XIAO" : "電腦");
        const poles = summary.poles ?? 0;
        const danger = summary.dangerous_poles ?? 0;
        const critical = summary.critical_vegetation ?? 0;
        const dangerText = danger > 0 || critical > 0 ? "有危險" : "未見危急植被";
        setStatus(
          `檢測中 · ${name}鏡頭 · ${dangerText} · 電線桿 ${poles} · 危險電線桿 ${danger} · 危急植被 ${critical}`
        );
        statusBox.classList.toggle("error", danger > 0 || critical > 0);
        if (Array.isArray(data.pole_marks)) {
          applyLivePoles(data.pole_marks.filter((mark) => mark.danger));
        }
      }
    } else {
      clearLivePoles();
    }
    return data;
  } catch (_error) {
    setStatus("偵測伺服器已停止，請重新整理頁面。", true);
    return null;
  }
}

function selectSource(next) {
  source = next === "xiao" ? "xiao" : "pc";
  sourcePc.classList.toggle("active", source === "pc");
  sourceXiao.classList.toggle("active", source === "xiao");
  if (streaming) {
    startStream();
  }
}

startBtn.addEventListener("click", startStream);
stopBtn.addEventListener("click", stopStream);
sourcePc.addEventListener("click", () => selectSource("pc"));
sourceXiao.addEventListener("click", () => selectSource("xiao"));
linkUsb.addEventListener("click", () => {
  linkPinned = false;
  paintLink("usb");
  source = "xiao";
  sourcePc.classList.toggle("active", false);
  sourceXiao.classList.toggle("active", true);
  startStream();
});
linkWifi.addEventListener("click", () => {
  linkPinned = true;
  paintLink("wifi");
  source = "xiao";
  sourcePc.classList.toggle("active", false);
  sourceXiao.classList.toggle("active", true);
  wifiSsid.focus();
});

wifiForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const ssid = wifiSsid.value.trim();
  if (!ssid) {
    wifiNote.textContent = "請填 2.4GHz 的 Wi-Fi 名稱。";
    return;
  }
  wifiBtn.disabled = true;
  wifiNote.textContent = "正在幫 XIAO 加入 Wi-Fi…";
  try {
    const response = await fetch("/xiao/wifi", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ssid, password: wifiPass.value }),
    });
    const data = await response.json();
    wifiNote.textContent = data.message || "XIAO 沒有回應。";
    if (data.ok) {
      linkPinned = false;
      paintLink("wifi");
      source = "xiao";
      sourcePc.classList.toggle("active", false);
      sourceXiao.classList.toggle("active", true);
      startStream();
    } else if (data.link) {
      xiaoLinkText.textContent = linkSentence(data.link);
    }
  } catch (_error) {
    wifiNote.textContent = "送不出 Wi-Fi 設定。請確認智桿視界還開著。";
  } finally {
    wifiBtn.disabled = false;
  }
});

function pushConfidence() {
  const conf = currentConfidence();
  fetch(`/confidence?conf=${conf.toFixed(2)}`).catch(() => {});
}

confidenceInput.addEventListener("change", () => {
  syncConfidence(confidenceInput);
  if (!streaming) {
    return;
  }
  clearTimeout(restartTimer);
  restartTimer = setTimeout(pushConfidence, 150);
});

confidenceRange.addEventListener("input", () => {
  syncConfidence(confidenceRange);
  if (!streaming) {
    return;
  }
  clearTimeout(restartTimer);
  restartTimer = setTimeout(pushConfidence, 150);
});

video.addEventListener("load", () => {
  if (streaming) {
    refreshHealth();
  }
});

video.addEventListener("error", () => {
  if (!streaming) {
    return;
  }
  setStatus(source === "xiao" ? XIAO_ERROR : CAMERA_ERROR, true);
});

document.getElementById("street-back")?.addEventListener("click", hideStreetFrame);

droneForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  droneBtn.disabled = true;
  droneNote.textContent = "正在更新地圖…";
  try {
    const response = await fetch("/drone", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lat: droneLat.value.trim(), lng: droneLng.value.trim() }),
    });
    const data = await response.json();
    droneNote.textContent = data.message || "沒能更新地圖。";
    if (data.ok && data.drone) {
      showDrone(data.drone.lat, data.drone.lng);
    }
  } catch (_error) {
    droneNote.textContent = "送不出座標。請確認智桿視界還開著。";
  } finally {
    droneBtn.disabled = false;
  }
});

setInterval(refreshHealth, 2000);
refreshHealth();

const mapsScript = document.createElement("script");
mapsScript.src = `https://maps.googleapis.com/maps/api/js?key=${MAPS_KEY}&language=zh-HK&region=HK&callback=initTaiTongMap&v=weekly`;
mapsScript.async = true;
document.head.appendChild(mapsScript);

const VEG_POINTS = [
  { x: 16, y: 24, level: "normal", desc: "安全植被" },
  { x: 30, y: 18, level: "noncritical", desc: "屋頂旁樹枝" },
  { x: 22, y: 42, level: "critical", desc: "雜草過密" },
  { x: 38, y: 32, level: "normal", desc: "已清理草地" },
  { x: 28, y: 56, level: "noncritical", desc: "路邊草叢" },
  { x: 14, y: 66, level: "critical", desc: "樹枝靠近電線" },
  { x: 46, y: 22, level: "normal", desc: "開闊道路旁" },
  { x: 42, y: 46, level: "noncritical", desc: "未修剪樹枝" },
  { x: 34, y: 70, level: "critical", desc: "枯樹區" },
  { x: 54, y: 36, level: "normal", desc: "修剪後綠地" },
  { x: 62, y: 52, level: "noncritical", desc: "靠近村屋雜草" },
  { x: 50, y: 64, level: "critical", desc: "密集灌木阻路" },
  { x: 70, y: 60, level: "noncritical", desc: "樹枝阻路" },
  { x: 78, y: 42, level: "normal", desc: "低風險農地" },
  { x: 88, y: 54, level: "critical", desc: "過度生長灌木" },
  { x: 74, y: 74, level: "noncritical", desc: "山邊草叢" },
  { x: 58, y: 82, level: "normal", desc: "已清理通道" },
  { x: 40, y: 84, level: "critical", desc: "枯枝堆積" },
  { x: 24, y: 80, level: "noncritical", desc: "圍欄旁雜草" },
  { x: 10, y: 48, level: "normal", desc: "開闊空地" },
  { x: 12, y: 84, level: "noncritical", desc: "溪邊草叢" },
  { x: 56, y: 48, level: "critical", desc: "電線下雜草" },
  { x: 48, y: 58, level: "normal", desc: "有人管理花圃" },
  { x: 84, y: 72, level: "noncritical", desc: "小路視線受阻" },
  { x: 20, y: 28, level: "critical", desc: "枯樹靠近屋簷" },
  { x: 66, y: 28, level: "noncritical", desc: "視線受阻小路" },
];

const LEVEL_STATUS = {
  critical: "發現高危植被",
  noncritical: "發現中度風險植被",
  normal: "普通植被",
};

const LEVEL_NAME = {
  critical: "危險植被 · critical vegetation",
  noncritical: "非緊急植被 · non-critical vegetation",
  normal: "普通植被 · normal vegetation",
};

const vegLayer = document.getElementById("veg-layer");
const inspectPoint = document.getElementById("inspect-point");
const inspectPercent = document.getElementById("inspect-percent");
const inspectStatus = document.getElementById("inspect-status");
const inspectTrack = document.getElementById("inspect-track");
const inspectFill = document.getElementById("inspect-fill");
const inspectStart = document.getElementById("inspect-start");
const inspectPause = document.getElementById("inspect-pause");
const inspectReset = document.getElementById("inspect-reset");

let inspectIndex = 0;
let inspectTimer = 0;
let inspectRunning = false;

function pad2(value) {
  return String(value).padStart(2, "0");
}

function setInspectStatus(message, tone) {
  inspectStatus.textContent = message;
  inspectStatus.classList.remove("is-run", "is-ok", "is-warn", "is-critical");
  if (tone) {
    inspectStatus.classList.add(tone);
  }
}

function renderInspect() {
  const total = VEG_POINTS.length;
  const percent = Math.round((inspectIndex / total) * 100);
  inspectPoint.textContent = `${pad2(inspectIndex)} / ${pad2(total)}`;
  inspectPercent.textContent = `${percent}%`;
  inspectFill.style.width = `${percent}%`;
  inspectTrack.setAttribute("aria-valuenow", String(percent));
  inspectTrack.setAttribute("aria-valuemax", "100");
}

function closeTips() {
  vegLayer.querySelectorAll(".veg-marker.is-open").forEach((node) => {
    node.classList.remove("is-open");
  });
}

function placeMarker(point, index) {
  const marker = document.createElement("button");
  marker.type = "button";
  marker.className = `veg-marker ${point.level}`;
  marker.style.left = `${point.x}%`;
  marker.style.top = `${point.y}%`;
  marker.textContent = pad2(index + 1);
  marker.setAttribute("aria-label", `${pad2(index + 1)} ${LEVEL_NAME[point.level]} ${point.desc}`);
  if (point.y < 28) {
    marker.classList.add("tip-below");
  }
  if (point.x > 78) {
    marker.classList.add("tip-left");
  } else if (point.x < 16) {
    marker.classList.add("tip-right");
  }

  const tip = document.createElement("span");
  tip.className = "veg-tip";
  tip.setAttribute("role", "tooltip");
  const number = document.createElement("b");
  number.textContent = `編號 ${pad2(index + 1)}`;
  const level = document.createElement("span");
  level.textContent = `風險等級 ${LEVEL_NAME[point.level]}`;
  const desc = document.createElement("span");
  desc.textContent = point.desc;
  tip.append(number, level, desc);
  marker.appendChild(tip);
  marker.addEventListener("click", (event) => {
    event.stopPropagation();
    const opened = marker.classList.contains("is-open");
    closeTips();
    marker.classList.toggle("is-open", !opened);
  });
  vegLayer.appendChild(marker);
}

function nextDelay() {
  return 500 + Math.floor(Math.random() * 501);
}

function finishInspect() {
  inspectRunning = false;
  window.clearTimeout(inspectTimer);
  inspectStart.disabled = true;
  inspectPause.disabled = true;
  setInspectStatus("巡檢完成", "is-run");
  renderInspect();
}

function revealNext() {
  if (!inspectRunning) {
    return;
  }
  if (inspectIndex >= VEG_POINTS.length) {
    finishInspect();
    return;
  }
  const point = VEG_POINTS[inspectIndex];
  placeMarker(point, inspectIndex);
  inspectIndex += 1;
  const tone = point.level === "critical"
    ? "is-critical"
    : point.level === "noncritical"
      ? "is-warn"
      : "is-ok";
  setInspectStatus(LEVEL_STATUS[point.level], tone);
  renderInspect();
  if (inspectIndex >= VEG_POINTS.length) {
    inspectRunning = false;
    inspectStart.disabled = true;
    inspectPause.disabled = true;
    inspectTimer = window.setTimeout(() => {
      setInspectStatus("巡檢完成", "is-run");
    }, 800);
    return;
  }
  inspectTimer = window.setTimeout(revealNext, nextDelay());
}

function startInspect() {
  if (inspectRunning || inspectIndex >= VEG_POINTS.length) {
    return;
  }
  inspectRunning = true;
  inspectStart.disabled = true;
  inspectPause.disabled = false;
  setInspectStatus("巡檢中", "is-run");
  inspectTimer = window.setTimeout(revealNext, nextDelay());
}

function pauseInspect() {
  if (!inspectRunning) {
    return;
  }
  inspectRunning = false;
  window.clearTimeout(inspectTimer);
  inspectStart.disabled = false;
  inspectPause.disabled = true;
  setInspectStatus("已暫停", "");
}

function resetInspect() {
  inspectRunning = false;
  window.clearTimeout(inspectTimer);
  inspectIndex = 0;
  vegLayer.querySelectorAll(".veg-marker").forEach((node) => node.remove());
  inspectStart.disabled = false;
  inspectPause.disabled = true;
  setInspectStatus("待命", "");
  renderInspect();
}

inspectStart.addEventListener("click", startInspect);
inspectPause.addEventListener("click", pauseInspect);
inspectReset.addEventListener("click", resetInspect);
document.addEventListener("click", closeTips);
renderInspect();
