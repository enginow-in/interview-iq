import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ServerUrl } from '../App';
import { FaArrowLeft } from 'react-icons/fa';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
} from 'recharts';

function Dashboard() {
  const [interviews, setInterviews] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchInterviews = async () => {
      try {
        const result = await axios.get(ServerUrl + '/api/interview/get-interview', {
          withCredentials: true,
        });
        // Sort ascending by date for the line chart (chronological)
        const sortedData = result.data.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
        setInterviews(sortedData);
      } catch (error) {
        console.error(error);
      }
    };

    fetchInterviews();
  }, []);

  // Prepare Data for Line Chart
  const lineChartData = interviews.map((item, index) => ({
    name: `Int ${index + 1}`,
    score: item.finalScore || 0,
  }));

  // Prepare Data for Radar Chart (Average of Confidence, Communication, Correctness)
  const calculateRadarData = () => {
    let totalConfidence = 0;
    let totalCommunication = 0;
    let totalCorrectness = 0;
    let validInterviews = 0;

    interviews.forEach((interview) => {
      if (interview.questions && interview.questions.length > 0) {
        let ic = 0, icomm = 0, icorr = 0;
        interview.questions.forEach((q) => {
          ic += q.confidence || 0;
          icomm += q.communication || 0;
          icorr += q.correctness || 0;
        });
        totalConfidence += ic / interview.questions.length;
        totalCommunication += icomm / interview.questions.length;
        totalCorrectness += icorr / interview.questions.length;
        validInterviews++;
      }
    });

    if (validInterviews === 0) return [];

    return [
      { subject: 'Confidence', A: Number((totalConfidence / validInterviews).toFixed(1)), fullMark: 10 },
      { subject: 'Communication', A: Number((totalCommunication / validInterviews).toFixed(1)), fullMark: 10 },
      { subject: 'Correctness', A: Number((totalCorrectness / validInterviews).toFixed(1)), fullMark: 10 },
    ];
  };

  const radarData = calculateRadarData();

  return (
    <div className="min-h-screen bg-linear-to-br from-gray-50 to-emerald-50 py-10">
      <div className="w-[90vw] lg:w-[80vw] max-w-[90%] mx-auto">
        <div className="mb-10 w-full flex items-start gap-4 flex-wrap">
          <button
            onClick={() => navigate('/')}
            className="mt-1 p-3 rounded-full bg-white shadow hover:shadow-md transition"
          >
            <FaArrowLeft className="text-gray-600" />
          </button>
          <div>
            <h1 className="text-3xl font-bold flex-nowrap text-gray-800">Analytics Dashboard</h1>
            <p className="text-gray-500 mt-2">Track your progress and skill improvements over time</p>
          </div>
        </div>

        {interviews.length === 0 ? (
          <div className="bg-white p-10 rounded-2xl shadow text-center">
            <p className="text-gray-500">No interviews found. Start your first interview to see analytics.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Line Chart Card */}
            <div className="bg-white p-6 rounded-2xl shadow-md border border-gray-100">
              <h3 className="text-xl font-semibold mb-6 text-gray-800">Overall Score Trend</h3>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={lineChartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis domain={[0, 10]} />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="score" stroke="#059669" strokeWidth={3} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Radar Chart Card */}
            <div className="bg-white p-6 rounded-2xl shadow-md border border-gray-100">
              <h3 className="text-xl font-semibold mb-6 text-gray-800">Average Performance Metrics</h3>
              <div className="h-[300px] w-full">
                {radarData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
                      <PolarGrid />
                      <PolarAngleAxis dataKey="subject" />
                      <PolarRadiusAxis angle={30} domain={[0, 10]} />
                      <Radar
                        name="Performance"
                        dataKey="A"
                        stroke="#059669"
                        fill="#10b981"
                        fillOpacity={0.6}
                      />
                    </RadarChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="text-gray-400 text-center mt-20">Insufficient data for metrics.</p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Dashboard;
