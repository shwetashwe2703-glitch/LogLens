import { useState } from "react";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from "recharts";

import {
  MapContainer,
  TileLayer,
  Marker,
  Popup
} from "react-leaflet";

import "leaflet/dist/leaflet.css";

const API_URL =
  import.meta.env.VITE_API_URL ||
  (window.location.hostname === "localhost"
    ? "http://localhost:5000"
    : "https://loglens-api-shweta-2026.onrender.com");


function App() {

  const [file, setFile] = useState(null);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  const [report, setReport] = useState(null);

  const [jobId, setJobId] = useState("");

  const [jobStatus, setJobStatus] = useState("");


  /*
   * Start asynchronous analysis
   */

  const startAnalysisJob = async (selectedFile) => {

    if (!selectedFile) {

      setError(
        "Please select a .log file first."
      );

      return;

    }


    setLoading(true);

    setError("");

    setReport(null);

    setJobId("");

    setJobStatus("Creating analysis job...");


    try {

      const formData = new FormData();

      formData.append(
        "logFile",
        selectedFile
      );


      /*
       * Create asynchronous job
       */

      const response = await fetch(
        `${API_URL}/api/jobs/upload`,
        {
          method: "POST",
          body: formData
        }
      );


      const data =
        await response.json();


      if (!response.ok || !data.success) {

        throw new Error(
          data.message ||
          "Could not create analysis job."
        );

      }


      /*
       * Store Job ID
       */

      setJobId(data.jobId);

      setJobStatus(data.status);


      /*
       * Start polling
       */

      pollJobStatus(data.jobId);

    }


    catch (err) {

      setError(err.message);

      setLoading(false);

      setJobStatus("");

    }

  };


  /*
   * Poll Job Status
   */

  const pollJobStatus = (id) => {

    const poll = async () => {

      try {

        const response = await fetch(
          `${API_URL}/api/jobs/${id}`
        );


        const data =
          await response.json();


        if (!response.ok || !data.success) {

          throw new Error(
            data.message ||
            "Could not check job status."
          );

        }


        /*
         * Update status on screen
         */

        setJobStatus(
          data.status
        );


        /*
         * Job completed
         */

        if (data.status === "completed") {

          await fetchJobReport(id);

          return;

        }


        /*
         * Job failed
         */

        if (data.status === "failed") {

          throw new Error(
            data.error ||
            "Log analysis failed."
          );

        }


        /*
         * Still processing
         *
         * Check again after 1 second.
         */

        setTimeout(
          poll,
          1000
        );

      }


      catch (err) {

        setError(err.message);

        setLoading(false);

        setJobStatus("failed");

      }

    };


    poll();

  };


  /*
   * Get completed report
   */

  const fetchJobReport = async (id) => {

    try {

      const response = await fetch(
        `${API_URL}/api/jobs/${id}/report`
      );


      const data =
        await response.json();


      if (!response.ok || !data.success) {

        throw new Error(
          data.message ||
          "Could not retrieve report."
        );

      }


      /*
       * Store report
       */

      setReport(data.report);

      setJobStatus("completed");

      setLoading(false);

    }


    catch (err) {

      setError(err.message);

      setLoading(false);

    }

  };


  /*
   * Analyze selected file
   */

  const handleAnalyze = () => {

    startAnalysisJob(file);

  };


  /*
   * Load Demo Log
   */

  const handleDemo = async () => {

    try {

      setLoading(true);

      setError("");

      setReport(null);

      setJobId("");

      setJobStatus(
        "Loading demo log..."
      );


      const response =
        await fetch("/demo.log");


      if (!response.ok) {

        throw new Error(
          "Demo log could not be loaded."
        );

      }


      const blob =
        await response.blob();


      const demoFile =
        new File(
          [blob],
          "demo.log",
          {
            type: "text/plain"
          }
        );


      setFile(demoFile);


      /*
       * Send demo file
       * through async job system.
       */

      await startAnalysisJob(
        demoFile
      );

    }


    catch (err) {

      setError(err.message);

      setLoading(false);

      setJobStatus("");

    }

  };


  /*
   * Analysis data
   */

  const analysis =
    report?.analysis;
  const exportReport = () => {

  if (!report) {
    return;
  }

  const exportData = {
    generatedAt: new Date().toISOString(),
    jobId: jobId || null,
    report
  };

  const blob = new Blob(
    [JSON.stringify(exportData, null, 2)],
    {
      type: "application/json"
    }
  );

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;

  link.download = `loglens-report-${jobId || "report"}.json`;

  document.body.appendChild(link);

  link.click();

  document.body.removeChild(link);

  URL.revokeObjectURL(url);
  };

  /*
   * Timeline data
   */

  const timelineData =
    analysis
      ? Object.entries(
          analysis.attacksByHour || {}
        ).map(
          ([hour, attacks]) => ({
            hour,
            attacks
          })
        )
      : [];


  /*
   * Attack type data
   */

  const attackTypeData =
    analysis
      ? Object.entries(
          analysis.attackTypes || {}
        ).map(
          ([type, count]) => ({
            name:
              type.replaceAll(
                "_",
                " "
              ),
            value: count
          })
        )
      : [];


  return (

    <div className="app">


      {/* HEADER */}

      <header className="header">

        <div>

          <h1>
            LogLens
          </h1>

          <p>
            Security Log Analysis Dashboard
          </p>

        </div>


        <div className="status">

          <span className="status-dot"></span>

          System Online

        </div>

      </header>



      <main className="dashboard">


        {/* UPLOAD */}

        <section className="upload-section">

          <h2>
            Analyze Security Logs
          </h2>


          <p>

            Upload an Apache or Nginx{" "}

            <strong>.log</strong>{" "}

            file to detect security threats.

          </p>


          <div className="upload-box">


            <input
              type="file"
              accept=".log"
              onChange={(e) => {

                setFile(
                  e.target.files[0]
                );

                setError("");

                setReport(null);

                setJobId("");

                setJobStatus("");

              }}
            />


            {file && (

              <p className="selected-file">

                Selected:{" "}

                {file.name}

              </p>

            )}


            <div className="upload-actions">


              <button
                className="primary-btn"
                onClick={handleAnalyze}
                disabled={loading}
              >

                {loading
                  ? "Processing..."
                  : "Analyze Log"}

              </button>


              <button
                className="secondary-btn"
                onClick={handleDemo}
                disabled={loading}
              >

                Load Demo Log

              </button>


            </div>


            {/* JOB INFORMATION */}

            {jobId && (

              <div className="job-status">

                <p>

                  <strong>
                    Job ID:
                  </strong>{" "}

                  {jobId}

                </p>


                <p>

                  <strong>
                    Status:
                  </strong>{" "}

                  {jobStatus}

                  {loading && (
                    <span>
                      {" "}⏳
                    </span>
                  )}

                </p>

              </div>

            )}


            {error && (

              <p className="error-message">

                {error}

              </p>

            )}


          </div>

        </section>
        {report && (

            <div className="report-actions">

                <button
                    className="secondary-btn"
                    onClick={exportReport}
                >
                    Export Report
                </button>

            </div>

        )}



        {/* STATISTICS */}

        <section className="stats-grid">


          <div className="stat-card">

            <span>
              Total Attacks
            </span>

            <strong>
              {analysis?.totalAttacks ?? 0}
            </strong>

          </div>


          <div className="stat-card high">

            <span>
              High Severity
            </span>

            <strong>
              {analysis?.highSeverity ?? 0}
            </strong>

          </div>


          <div className="stat-card medium">

            <span>
              Medium Severity
            </span>

            <strong>
              {analysis?.mediumSeverity ?? 0}
            </strong>

          </div>


          <div className="stat-card low">

            <span>
              Low Severity
            </span>

            <strong>
              {analysis?.lowSeverity ?? 0}
            </strong>

          </div>


        </section>



        {/* CHARTS */}

        <section className="dashboard-grid">


          {/* TIMELINE */}

          <div className="panel">

            <h2>
              Attacks per Hour
            </h2>


            {timelineData.length > 0 ? (

              <ResponsiveContainer
                width="100%"
                height={230}
              >

                <LineChart
                  data={timelineData}
                >

                  <CartesianGrid
                    strokeDasharray="3 3"
                  />


                  <XAxis
                    dataKey="hour"
                    tick={{
                      fontSize: 10
                    }}
                  />


                  <YAxis
                    allowDecimals={false}
                  />


                  <Tooltip />


                  <Line
                    type="monotone"
                    dataKey="attacks"
                    stroke="#ef4444"
                    strokeWidth={3}
                    dot={{
                      r: 4
                    }}
                  />

                </LineChart>

              </ResponsiveContainer>

            ) : (

              <div className="chart-placeholder">

                Analyze a log to view
                the timeline.

              </div>

            )}

          </div>



          {/* ATTACK TYPES */}

          <div className="panel">

            <h2>
              Attack Types
            </h2>


            {attackTypeData.length > 0 ? (

              <ResponsiveContainer
                width="100%"
                height={230}
              >

                <PieChart>

                  <Pie
                    data={attackTypeData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label
                  >

                    {attackTypeData.map(
                      (entry, index) => (

                        <Cell
                          key={`cell-${index}`}
                        />

                      )
                    )}

                  </Pie>


                  <Tooltip />

                  <Legend />

                </PieChart>

              </ResponsiveContainer>

            ) : (

              <div className="chart-placeholder">

                Analyze a log to view
                attack types.

              </div>

            )}

          </div>


        </section>



        {/* TOP ATTACKERS + GEOIP */}

        <section className="dashboard-grid">


          {/* TOP ATTACKERS */}

          <div className="panel">

            <h2>
              Top Attackers
            </h2>


            <table>

              <thead>

                <tr>

                  <th>
                    IP Address
                  </th>

                  <th>
                    Attacks
                  </th>

                </tr>

              </thead>


              <tbody>


                {analysis?.topAttackers?.length > 0 ? (

                  analysis.topAttackers.map(
                    (attacker) => (

                      <tr
                        key={attacker.ip}
                      >

                        <td>
                          {attacker.ip}
                        </td>

                        <td>
                          {attacker.attacks}
                        </td>

                      </tr>

                    )
                  )

                ) : (

                  <tr>

                    <td>
                      No data
                    </td>

                    <td>
                      0
                    </td>

                  </tr>

                )}


              </tbody>

            </table>

          </div>



          {/* GEOIP MAP */}

          <div className="panel">

            <h2>
              Attacker Locations
            </h2>


            {analysis?.attackerLocations?.some(
              (location) =>
                location.latitude !== null &&
                location.longitude !== null
            ) ? (


              <MapContainer
                center={[20, 0]}
                zoom={2}
                style={{
                  height: "260px",
                  width: "100%",
                  borderRadius: "8px"
                }}
              >


                <TileLayer
                  attribution="&copy; OpenStreetMap contributors"
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />


                {analysis.attackerLocations

                  .filter(
                    (location) =>
                      location.latitude !== null &&
                      location.longitude !== null
                  )

                  .map(
                    (location) => (

                      <Marker
                        key={location.ip}
                        position={[
                          location.latitude,
                          location.longitude
                        ]}
                      >

                        <Popup>

                          <strong>
                            {location.ip}
                          </strong>

                          <br />

                          Country:{" "}
                          {location.country}

                          <br />

                          City:{" "}
                          {location.city}

                        </Popup>

                      </Marker>

                    )
                  )}


              </MapContainer>


            ) : (

              <div className="map-placeholder">

                No geographic attack
                data available.

              </div>

            )}


          </div>


        </section>


      </main>


    </div>

  );

}


export default App;