const express = require('express');
const cors = require('cors');
const edge = require('edge-js');

const app = express();
const port = 3000;

app.use(cors());
app.use(express.json());

// Функция для Discover (получение списка LD)
const discover = edge.func({
    source: function () {/*
        using System;
        using System.Runtime.InteropServices;
        using System.Threading.Tasks;

        public class Startup
        {
            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern IntPtr IedConnection_create();

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern void IedConnection_connect(IntPtr self, ref int error, string hostname, int tcpPort);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern IntPtr IedConnection_getServerDirectory(IntPtr self, ref int error, bool getFileNames);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern IntPtr LinkedList_getNext(IntPtr list);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern IntPtr LinkedList_getData(IntPtr list);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern void LinkedList_destroy(IntPtr list);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern void IedConnection_destroy(IntPtr self);

            public async Task<object> Invoke(object input)
            {
                string ip = input as string;
                int error = 0;
                IntPtr conn = IedConnection_create();
                IedConnection_connect(conn, ref error, ip, 102);

                if (error != 0)
                {
                    IedConnection_destroy(conn);
                    return new { error = "Ошибка соединения с устройством, код: " + error };
                }

                IntPtr ldList = IedConnection_getServerDirectory(conn, ref error, false);

                if (error != 0)
                {
                    IedConnection_destroy(conn);
                    return new { error = "Ошибка получения списка LD, код: " + error };
                }

                var result = new System.Collections.Generic.List<string>();
                IntPtr current = LinkedList_getNext(ldList);
                while (current != IntPtr.Zero)
                {
                    IntPtr dataPtr = LinkedList_getData(current);
                    string ldName = Marshal.PtrToStringAnsi(dataPtr);
                    result.Add(ldName);
                    current = LinkedList_getNext(current);
                }
                LinkedList_destroy(ldList);
                IedConnection_destroy(conn);

                return result.ToArray();
            }
        }
    */},
    references: []
});

// HTTP-эндпоинт Discover
app.get('/discover', (req, res) => {
    const ip = req.query.ip || '10.26.5.100'; // Можно передать IP через ?ip=...
    discover(ip, function (error, result) {
        if (error) {
            res.status(500).json({ error: error.toString() });
        } else if (result.error) {
            res.status(500).json(result);
        } else {
            res.json({ logicalDevices: result });
        }
    });
});

// Функция для получения списка LN по LD
const getLogicalNodes = edge.func({
    source: function () {/*
        using System;
        using System.Runtime.InteropServices;
        using System.Threading.Tasks;

        public class Startup
        {
            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern IntPtr IedConnection_create();

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern void IedConnection_connect(IntPtr self, ref int error, string hostname, int tcpPort);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern IntPtr IedConnection_getLogicalDeviceDirectory(IntPtr self, ref int error, string ldName);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern IntPtr LinkedList_getNext(IntPtr list);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern IntPtr LinkedList_getData(IntPtr list);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern void LinkedList_destroy(IntPtr list);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern void IedConnection_destroy(IntPtr self);

            public async Task<object> Invoke(object input)
            {
                dynamic inp = input;
                string ip = inp.ip;
                string ldName = inp.ldName;
                int error = 0;
                IntPtr conn = IedConnection_create();
                IedConnection_connect(conn, ref error, ip, 102);

                if (error != 0)
                {
                    IedConnection_destroy(conn);
                    return new { error = "Ошибка соединения с устройством, код: " + error };
                }

                IntPtr lnList = IedConnection_getLogicalDeviceDirectory(conn, ref error, ldName);

                if (error != 0)
                {
                    IedConnection_destroy(conn);
                    return new { error = "Ошибка получения списка LN, код: " + error };
                }

                var result = new System.Collections.Generic.List<string>();
                IntPtr current = LinkedList_getNext(lnList);
                while (current != IntPtr.Zero)
                {
                    IntPtr dataPtr = LinkedList_getData(current);
                    string lnName = Marshal.PtrToStringAnsi(dataPtr);
                    result.Add(lnName);
                    current = LinkedList_getNext(current);
                }
                LinkedList_destroy(lnList);
                IedConnection_destroy(conn);

                return result.ToArray();
            }
        }
    */},
    references: []
});

// Эндпоинт для получения списка LN по LD
app.get('/logicalnodes', (req, res) => {
    const ip = req.query.ip;
    const ldName = req.query.ldName;
    if (!ip || !ldName) {
        return res.status(400).json({ error: 'Необходимо указать параметры ip и ldName' });
    }
    getLogicalNodes({ ip, ldName }, function (error, result) {
        if (error) {
            res.status(500).json({ error: error.toString() });
        } else if (result.error) {
            res.status(500).json(result);
        } else {
            res.json({ logicalNodes: result });
        }
    });
});

// Функция для получения полного списка элементов Logical Device Directory (LN, DO, DA и т.д.)
const getLogicalDirectory = edge.func({
    source: function () {/*
        using System;
        using System.Runtime.InteropServices;
        using System.Threading.Tasks;
        using System.Collections.Generic;

        public class Startup
        {
            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern IntPtr IedConnection_create();

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern void IedConnection_connect(IntPtr self, ref int error, string hostname, int tcpPort);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern IntPtr IedConnection_getLogicalDeviceDirectory(IntPtr self, ref int error, string ldName);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern IntPtr LinkedList_getNext(IntPtr list);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern IntPtr LinkedList_getData(IntPtr list);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern void LinkedList_destroy(IntPtr list);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern void IedConnection_destroy(IntPtr self);

            public async Task<object> Invoke(object input)
            {
                dynamic inp = input;
                string ip = inp.ip;
                string ldName = inp.ldName;
                int error = 0;
                IntPtr conn = IedConnection_create();
                IedConnection_connect(conn, ref error, ip, 102);

                if (error != 0)
                {
                    IedConnection_destroy(conn);
                    return new { error = "Ошибка соединения с устройством, код: " + error };
                }

                IntPtr list = IedConnection_getLogicalDeviceDirectory(conn, ref error, ldName);
                if (error != 0)
                {
                    IedConnection_destroy(conn);
                    return new { error = "Ошибка получения LogicalDeviceDirectory, код: " + error };
                }

                var allItems = new List<string>();
                IntPtr current = LinkedList_getNext(list);
                while (current != IntPtr.Zero)
                {
                    IntPtr dataPtr = LinkedList_getData(current);
                    string name = Marshal.PtrToStringAnsi(dataPtr);
                    allItems.Add(name);
                    current = LinkedList_getNext(current);
                }
                LinkedList_destroy(list);
                IedConnection_destroy(conn);
                return allItems.ToArray();
            }
        }
    */},
    references: []
});

// Эндпоинт для получения полного Logical Device Directory
app.get('/logicaldirectory', (req, res) => {
    const ip = req.query.ip;
    const ldName = req.query.ldName;
    if (!ip || !ldName) {
        return res.status(400).json({ error: 'Необходимо указать параметры ip и ldName' });
    }
    getLogicalDirectory({ ip, ldName }, function (error, result) {
        if (error) {
            res.status(500).json({ error: error.toString() });
        } else if (result.error) {
            res.status(500).json(result);
        } else {
            res.json({ logicalDirectory: result });
        }
    });
});

// Функция для получения детальной информации о логическом узле
const getLogicalNodeDetails = edge.func({
    source: function () {/*
        using System;
        using System.Runtime.InteropServices;
        using System.Threading.Tasks;

        public class Startup
        {
            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern IntPtr IedConnection_create();

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern void IedConnection_connect(IntPtr self, ref int error, string hostname, int tcpPort);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern IntPtr IedConnection_getLogicalNodeDirectory(IntPtr self, ref int error, string logicalNodeReference, ACSIClass acsiClass);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern IntPtr IedConnection_getDataDirectory(IntPtr self, ref int error, string doRef);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern IntPtr LinkedList_getNext(IntPtr list);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern IntPtr LinkedList_getData(IntPtr list);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern void LinkedList_destroy(IntPtr list);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern void IedConnection_destroy(IntPtr self);

            public enum ACSIClass
            {
                ACSI_CLASS_DATA_OBJECT = 0,
                ACSI_CLASS_DATA_SET = 1,
                ACSI_CLASS_REPORT_CONTROL_BLOCK = 2,
                ACSI_CLASS_GOOSE_CONTROL_BLOCK = 3,
                ACSI_CLASS_GSECONTROL_BLOCK = 4,
                ACSI_CLASS_MSVCB = 5,
                ACSI_CLASS_USVCB = 6,
                ACSI_CLASS_URCB = 7,
                ACSI_CLASS_BRCB = 8,
                ACSI_CLASS_LCB = 9,
                ACSI_CLASS_LLCB = 10,
                ACSI_CLASS_SGCB = 11,
                ACSI_CLASS_SVCB = 12,
                ACSI_CLASS_DPC = 13,
                ACSI_CLASS_ISC = 14,
                ACSI_CLASS_ACT = 15,
                ACSI_CLASS_ACL = 16,
                ACSI_CLASS_ASG = 17,
                ACSI_CLASS_BAC = 18
            }

            public async Task<object> Invoke(object input)
            {
                dynamic inp = input;
                string ip = inp.ip;
                string ldName = inp.ldName;
                string lnName = inp.lnName;
                int error = 0;
                IntPtr conn = IedConnection_create();
                IedConnection_connect(conn, ref error, ip, 102);

                if (error != 0)
                {
                    IedConnection_destroy(conn);
                    return new { error = "Ошибка соединения с устройством, код: " + error };
                }

                var result = new System.Collections.Generic.Dictionary<string, object>();
                string lnRef = ldName + "/" + lnName;

                // Получаем Data Objects
                IntPtr doList = IedConnection_getLogicalNodeDirectory(conn, ref error, lnRef, ACSIClass.ACSI_CLASS_DATA_OBJECT);
                if (error == 0)
                {
                    var doItems = new System.Collections.Generic.Dictionary<string, object>();
                    IntPtr current = LinkedList_getNext(doList);
                    while (current != IntPtr.Zero)
                    {
                        string doName = Marshal.PtrToStringAnsi(LinkedList_getData(current));
                        string doRef = lnRef + "." + doName;
                        
                        // Получаем Data Attributes для каждого DO
                        IntPtr daList = IedConnection_getDataDirectory(conn, ref error, doRef);
                        if (error == 0)
                        {
                            var daItems = new System.Collections.Generic.List<string>();
                            IntPtr daCurrent = LinkedList_getNext(daList);
                            while (daCurrent != IntPtr.Zero)
                            {
                                string daName = Marshal.PtrToStringAnsi(LinkedList_getData(daCurrent));
                                daItems.Add(daName);
                                daCurrent = LinkedList_getNext(daCurrent);
                            }
                            LinkedList_destroy(daList);
                            doItems[doName] = daItems.ToArray();
                        }
                        
                        current = LinkedList_getNext(current);
                    }
                    LinkedList_destroy(doList);
                    result["dataObjects"] = doItems;
                }

                // Получаем Data Sets
                IntPtr dsList = IedConnection_getLogicalNodeDirectory(conn, ref error, lnRef, ACSIClass.ACSI_CLASS_DATA_SET);
                if (error == 0)
                {
                    var dsItems = new System.Collections.Generic.List<string>();
                    IntPtr current = LinkedList_getNext(dsList);
                    while (current != IntPtr.Zero)
                    {
                        string dsName = Marshal.PtrToStringAnsi(LinkedList_getData(current));
                        dsItems.Add(dsName);
                        current = LinkedList_getNext(current);
                    }
                    LinkedList_destroy(dsList);
                    result["dataSets"] = dsItems.ToArray();
                }

                IedConnection_destroy(conn);
                return result;
            }
        }
    */},
    references: []
});

// Эндпоинт для получения детальной информации о логическом узле
app.get('/logicalnode', (req, res) => {
    const ip = req.query.ip;
    const ldName = req.query.ldName;
    const lnName = req.query.lnName;
    if (!ip || !ldName || !lnName) {
        return res.status(400).json({ error: 'Необходимо указать параметры ip, ldName и lnName' });
    }
    getLogicalNodeDetails({ ip, ldName, lnName }, function (error, result) {
        if (error) {
            res.status(500).json({ error: error.toString() });
        } else if (result.error) {
            res.status(500).json(result);
        } else {
            res.json(result);
        }
    });
});

// Функция для получения данных узла
const getNodeData = edge.func({
    source: function () {/*
        using System;
        using System.Runtime.InteropServices;
        using System.Threading.Tasks;

        public class Startup
        {
            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern IntPtr IedConnection_create();

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern void IedConnection_connect(IntPtr self, ref int error, string hostname, int tcpPort);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern IntPtr IedConnection_getDataDirectory(IntPtr self, ref int error, string ldName, string lnName);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern IntPtr LinkedList_getNext(IntPtr list);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern IntPtr LinkedList_getData(IntPtr list);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern void LinkedList_destroy(IntPtr list);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern void IedConnection_destroy(IntPtr self);

            public async Task<object> Invoke(object input)
            {
                dynamic inp = input;
                string ip = inp.ip;
                string ldName = inp.ldName;
                string lnName = inp.lnName;
                int error = 0;
                IntPtr conn = IedConnection_create();
                IedConnection_connect(conn, ref error, ip, 102);

                if (error != 0)
                {
                    IedConnection_destroy(conn);
                    return new { error = "Ошибка соединения с устройством, код: " + error };
                }

                string fullPath = ldName + "/" + lnName;
                IntPtr list = IedConnection_getDataDirectory(conn, ref error, fullPath, null);
                if (error != 0)
                {
                    IedConnection_destroy(conn);
                    return new { error = "Ошибка получения данных, код: " + error };
                }

                var items = new System.Collections.Generic.List<string>();
                IntPtr current = LinkedList_getNext(list);
                while (current != IntPtr.Zero)
                {
                    IntPtr dataPtr = LinkedList_getData(current);
                    string name = Marshal.PtrToStringAnsi(dataPtr);
                    items.Add(name);
                    current = LinkedList_getNext(current);
                }
                LinkedList_destroy(list);
                IedConnection_destroy(conn);
                return items.ToArray();
            }
        }
    */},
    references: []
});

// Эндпоинт для получения данных узла
app.get('/nodedata', (req, res) => {
    const ip = req.query.ip;
    const ldName = req.query.ldName;
    const lnName = req.query.lnName;
    if (!ip || !ldName || !lnName) {
        return res.status(400).json({ error: 'Необходимо указать параметры ip, ldName и lnName' });
    }
    getNodeData({ ip, ldName, lnName }, function (error, result) {
        if (error) {
            res.status(500).json({ error: error.toString() });
        } else if (result.error) {
            res.status(500).json(result);
        } else {
            res.json({ nodeData: result });
        }
    });
});

// Функция для получения полной структуры устройства
const getDeviceStructure = edge.func({
    source: function () {/*
        using System;
        using System.Runtime.InteropServices;
        using System.Threading.Tasks;
        using System.Collections.Generic;

        public class Startup
        {
            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern IntPtr IedConnection_create();

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern void IedConnection_connect(IntPtr self, ref int error, string hostname, int tcpPort);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern IntPtr IedConnection_getServerDirectory(IntPtr self, ref int error, bool getFileNames);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern IntPtr IedConnection_getLogicalDeviceDirectory(IntPtr self, ref int error, string ldName);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern IntPtr IedConnection_getLogicalNodeDirectory(IntPtr self, ref int error, string logicalNodeReference, ACSIClass acsiClass);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern IntPtr IedConnection_getDataDirectory(IntPtr self, ref int error, string dataReference);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern IntPtr LinkedList_getNext(IntPtr list);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern IntPtr LinkedList_getData(IntPtr list);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern void LinkedList_destroy(IntPtr list);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern void IedConnection_destroy(IntPtr self);

            public enum ACSIClass
            {
                ACSI_CLASS_DATA_OBJECT = 0,
                ACSI_CLASS_DATA_SET = 1,
                ACSI_CLASS_REPORT_CONTROL_BLOCK = 2,
                ACSI_CLASS_GOOSE_CONTROL_BLOCK = 3,
                ACSI_CLASS_GSECONTROL_BLOCK = 4,
                ACSI_CLASS_MSVCB = 5,
                ACSI_CLASS_USVCB = 6,
                ACSI_CLASS_URCB = 7,
                ACSI_CLASS_BRCB = 8,
                ACSI_CLASS_LCB = 9,
                ACSI_CLASS_LLCB = 10,
                ACSI_CLASS_SGCB = 11,
                ACSI_CLASS_SVCB = 12,
                ACSI_CLASS_DPC = 13,
                ACSI_CLASS_ISC = 14,
                ACSI_CLASS_ACT = 15,
                ACSI_CLASS_ACL = 16,
                ACSI_CLASS_ASG = 17,
                ACSI_CLASS_BAC = 18
            }

            public async Task<object> Invoke(object input)
            {
                dynamic inp = input;
                string ip = inp.ip;
                int error = 0;
                IntPtr conn = IedConnection_create();
                IedConnection_connect(conn, ref error, ip, 102);

                if (error != 0)
                {
                    IedConnection_destroy(conn);
                    return new { error = "Ошибка соединения с устройством, код: " + error };
                }

                // Получаем список LD
                IntPtr ldList = IedConnection_getServerDirectory(conn, ref error, false);
                if (error != 0)
                {
                    IedConnection_destroy(conn);
                    return new { error = "Ошибка получения списка LD, код: " + error };
                }

                var result = new Dictionary<string, object>();
                var logicalDevices = new List<object>();

                // Обрабатываем каждый LD
                IntPtr current = LinkedList_getNext(ldList);
                while (current != IntPtr.Zero)
                {
                    string ldName = Marshal.PtrToStringAnsi(LinkedList_getData(current));
                    var ld = new Dictionary<string, object>();
                    ld["name"] = ldName;

                    // Получаем список LN для LD
                    IntPtr lnList = IedConnection_getLogicalDeviceDirectory(conn, ref error, ldName);
                    if (error == 0)
                    {
                        var logicalNodes = new List<object>();
                        IntPtr lnCurrent = LinkedList_getNext(lnList);
                        while (lnCurrent != IntPtr.Zero)
                        {
                            string lnName = Marshal.PtrToStringAnsi(LinkedList_getData(lnCurrent));
                            var ln = new Dictionary<string, object>();
                            ln["name"] = lnName;

                            // Получаем Data Objects для LN
                            string lnRef = ldName + "/" + lnName;
                            IntPtr doList = IedConnection_getLogicalNodeDirectory(conn, ref error, lnRef, ACSIClass.ACSI_CLASS_DATA_OBJECT);
                            if (error == 0)
                            {
                                var dataObjects = new Dictionary<string, object>();
                                IntPtr doCurrent = LinkedList_getNext(doList);
                                while (doCurrent != IntPtr.Zero)
                                {
                                    string doName = Marshal.PtrToStringAnsi(LinkedList_getData(doCurrent));
                                    string doRef = lnRef + "." + doName;

                                    // Получаем Data Attributes для DO
                                    IntPtr daList = IedConnection_getDataDirectory(conn, ref error, doRef);
                                    if (error == 0)
                                    {
                                        var dataAttributes = new List<string>();
                                        IntPtr daCurrent = LinkedList_getNext(daList);
                                        while (daCurrent != IntPtr.Zero)
                                        {
                                            string daName = Marshal.PtrToStringAnsi(LinkedList_getData(daCurrent));
                                            dataAttributes.Add(daName);
                                            daCurrent = LinkedList_getNext(daCurrent);
                                        }
                                        LinkedList_destroy(daList);
                                        dataObjects[doName] = dataAttributes.ToArray();
                                    }
                                    doCurrent = LinkedList_getNext(doCurrent);
                                }
                                LinkedList_destroy(doList);
                                ln["dataObjects"] = dataObjects;
                            }

                            // Получаем Data Sets для LN
                            IntPtr dsList = IedConnection_getLogicalNodeDirectory(conn, ref error, lnRef, ACSIClass.ACSI_CLASS_DATA_SET);
                            if (error == 0)
                            {
                                var dataSets = new List<string>();
                                IntPtr dsCurrent = LinkedList_getNext(dsList);
                                while (dsCurrent != IntPtr.Zero)
                                {
                                    string dsName = Marshal.PtrToStringAnsi(LinkedList_getData(dsCurrent));
                                    dataSets.Add(dsName);
                                    dsCurrent = LinkedList_getNext(dsCurrent);
                                }
                                LinkedList_destroy(dsList);
                                ln["dataSets"] = dataSets.ToArray();
                            }

                            logicalNodes.Add(ln);
                            lnCurrent = LinkedList_getNext(lnCurrent);
                        }
                        LinkedList_destroy(lnList);
                        ld["logicalNodes"] = logicalNodes.ToArray();
                    }

                    logicalDevices.Add(ld);
                    current = LinkedList_getNext(current);
                }
                LinkedList_destroy(ldList);
                IedConnection_destroy(conn);

                result["logicalDevices"] = logicalDevices.ToArray();
                return result;
            }
        }
    */},
    references: []
});

// Эндпоинт для получения полной структуры устройства
app.get('/structure', (req, res) => {
    const ip = req.query.ip;
    if (!ip) {
        return res.status(400).json({ error: 'Необходимо указать параметр ip' });
    }
    getDeviceStructure({ ip }, function (error, result) {
        if (error) {
            res.status(500).json({ error: error.toString() });
        } else if (result.error) {
            res.status(500).json(result);
        } else {
            res.json(result);
        }
    });
});

// Эндпоинт для чтения Control Block (GOOSE/Report)
app.get('/read_cb', (req, res) => {
    const { ip, type, ref } = req.query;
    res.json({
        message: 'Заглушка: данные по Control Block',
        ip,
        type,
        ref,
        status: 'ok'
    });
});

// Функция для получения структуры DataSet
const getDataSetStructure = edge.func({
    source: function () {/*
        using System;
        using System.Runtime.InteropServices;
        using System.Threading.Tasks;
        using System.Collections.Generic;

        public class Startup
        {
            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern IntPtr IedConnection_create();

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern void IedConnection_connect(IntPtr self, ref int error, string hostname, int tcpPort);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern IntPtr IedConnection_getDataDirectory(IntPtr self, ref int error, string dataSetRef);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern IntPtr LinkedList_getNext(IntPtr list);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern IntPtr LinkedList_getData(IntPtr list);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern void LinkedList_destroy(IntPtr list);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern void IedConnection_destroy(IntPtr self);

            public async Task<object> Invoke(object input)
            {
                dynamic inp = input;
                string ip = inp.ip;
                string dataSetRef = inp.dataSetRef;
                int error = 0;
                IntPtr conn = IedConnection_create();
                IedConnection_connect(conn, ref error, ip, 102);

                if (error != 0)
                {
                    IedConnection_destroy(conn);
                    return new { error = "Ошибка соединения с устройством, код: " + error };
                }

                IntPtr doList = IedConnection_getDataDirectory(conn, ref error, dataSetRef);

                if (error != 0) {
                    IedConnection_destroy(conn);
                    return new { error = "Ошибка получения структуры DataSet, код: " + error };
                }

                var dataObjects = new List<string>();
                IntPtr doCurrent = LinkedList_getNext(doList);
                while (doCurrent != IntPtr.Zero)
                {
                    string doName = Marshal.PtrToStringAnsi(LinkedList_getData(doCurrent));
                    dataObjects.Add(doName);
                    doCurrent = LinkedList_getNext(doCurrent);
                }
                LinkedList_destroy(doList);
                IedConnection_destroy(conn);

                return new { dataObjects = dataObjects.ToArray() };
            }
        }
    */},
    references: []
});

// Эндпоинт для получения структуры DataSet
app.get('/dataset-structure', (req, res) => {
    const ip = req.query.ip;
    const dataSetRef = req.query.dataSetRef;

    if (!ip || !dataSetRef) {
        return res.status(400).json({ error: 'Необходимо указать параметры ip и dataSetRef' });
    }

    getDataSetStructure({ ip, dataSetRef }, function (error, result) {
        if (error) {
            res.status(500).json({ error: error.toString() });
        } else if (result.error) {
            res.status(500).json(result);
        } else {
            res.json(result);
        }
    });
});

// Функция для получения содержимого DataSet
const getDataSetDirectory = edge.func({
    source: function () {/*
        using System;
        using System.Runtime.InteropServices;
        using System.Threading.Tasks;
        using System.Collections.Generic;

        public class Startup
        {
            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern IntPtr IedConnection_create();

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern void IedConnection_connect(IntPtr self, ref int error, string hostname, int tcpPort);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern IntPtr IedConnection_getDataSetDirectory(IntPtr self, ref int error, string dataSetReference);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern IntPtr LinkedList_getNext(IntPtr list);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern IntPtr LinkedList_getData(IntPtr list);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern void LinkedList_destroy(IntPtr list);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern void IedConnection_destroy(IntPtr self);

            public async Task<object> Invoke(object input)
            {
                dynamic inp = input;
                string ip = inp.ip;
                string dataSetRef = inp.dataSetRef;
                int error = 0;
                IntPtr conn = IedConnection_create();
                IedConnection_connect(conn, ref error, ip, 102);

                if (error != 0)
                {
                    IedConnection_destroy(conn);
                    return new { error = "Ошибка соединения с устройством, код: " + error };
                }

                IntPtr doList = IedConnection_getDataSetDirectory(conn, ref error, dataSetRef);

                if (error != 0) {
                    IedConnection_destroy(conn);
                    return new { error = "Ошибка получения содержимого DataSet, код: " + error };
                }

                var dataObjects = new List<string>();
                IntPtr doCurrent = LinkedList_getNext(doList);
                while (doCurrent != IntPtr.Zero)
                {
                    string doName = Marshal.PtrToStringAnsi(LinkedList_getData(doCurrent));
                    dataObjects.Add(doName);
                    doCurrent = LinkedList_getNext(doCurrent);
                }
                LinkedList_destroy(doList);
                IedConnection_destroy(conn);

                return new { dataObjects = dataObjects.ToArray() };
            }
        }
    */},
    references: []
});

// Эндпоинт для получения содержимого DataSet
app.get('/dataset-directory', (req, res) => {
    const ip = req.query.ip;
    const dataSetRef = req.query.dataSetRef;

    if (!ip || !dataSetRef) {
        return res.status(400).json({ error: 'Необходимо указать параметры ip и dataSetRef' });
    }

    getDataSetDirectory({ ip, dataSetRef }, function (error, result) {
        if (error) {
            res.status(500).json({ error: error.toString() });
        } else if (result.error) {
            res.status(500).json(result);
        } else {
            res.json(result);
        }
    });
});

// Новый эндпоинт для получения значений DA в DataSet
const getDataSetValues = edge.func({
    source: function () {/*
        using System;
        using System.Runtime.InteropServices;
        using System.Threading.Tasks;
        using System.Collections.Generic;

        public class Startup
        {
            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern IntPtr IedConnection_create();

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern void IedConnection_connect(IntPtr self, ref int error, string hostname, int tcpPort);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern IntPtr IedConnection_readDataSetValues(IntPtr self, ref int error, string dataSetRef, IntPtr dataSet);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern IntPtr ClientDataSet_getValues(IntPtr dataSet);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern int ClientDataSet_getDataSetSize(IntPtr dataSet);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern void ClientDataSet_destroy(IntPtr dataSet);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern IntPtr MmsValue_getElement(IntPtr array, int index);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern IntPtr MmsValue_toString(IntPtr value);

            [DllImport("iec61850.dll", CallingConvention = CallingConvention.Cdecl)]
            public static extern void IedConnection_destroy(IntPtr self);

            public async Task<object> Invoke(object input)
            {
                dynamic inp = input;
                string ip = inp.ip;
                string dataSetRef = inp.dataSetRef;
                int error = 0;
                IntPtr conn = IedConnection_create();
                IntPtr dataSet = IntPtr.Zero;
                try
                {
                    Console.WriteLine("Подключение к устройству " + ip + "...");
                    IedConnection_connect(conn, ref error, ip, 102);

                    if (error != 0)
                    {
                        return new { error = "Ошибка соединения с устройством, код: " + error };
                    }

                    Console.WriteLine("Чтение DataSet: " + dataSetRef);
                    dataSet = IedConnection_readDataSetValues(conn, ref error, dataSetRef, IntPtr.Zero);

                    if (error != 0 || dataSet == IntPtr.Zero)
                    {
                        return new { error = "Ошибка чтения значений DataSet, код: " + error };
                    }

                    IntPtr valuesArray = ClientDataSet_getValues(dataSet);
                    int count = ClientDataSet_getDataSetSize(dataSet);

                    var values = new Dictionary<string, object>();
                    for (int i = 0; i < count; i++)
                    {
                        IntPtr valuePtr = MmsValue_getElement(valuesArray, i);
                        IntPtr strPtr = MmsValue_toString(valuePtr);
                        string valueStr = Marshal.PtrToStringAnsi(strPtr);
                        // valueStr формат: GGIO1.Ind1.stVal=true
                        if (!string.IsNullOrEmpty(valueStr) && valueStr.Contains("="))
                        {
                            var parts = valueStr.Split('=');
                            values[parts[0]] = parts[1];
                        }
                    }

                    return new { values = values };
                }
                catch (Exception ex)
                {
                    return new { error = "Неожиданная ошибка: " + ex.Message };
                }
                finally
                {
                    if (dataSet != IntPtr.Zero)
                    {
                        ClientDataSet_destroy(dataSet);
                    }
                    if (conn != IntPtr.Zero)
                    {
                        IedConnection_destroy(conn);
                    }
                }
            }
        }
    */},
    references: []
});

app.get('/dataset-values', (req, res) => {
    const ip = req.query.ip;
    const dataSetRef = req.query.dataSetRef;
    if (!ip || !dataSetRef) {
        return res.status(400).json({ error: 'Необходимо указать параметры ip и dataSetRef' });
    }
    getDataSetValues({ ip, dataSetRef }, function (error, result) {
        if (error) {
            res.status(500).json({ error: error.toString() });
        } else if (result.error) {
            res.status(500).json(result);
        } else {
            res.json(result);
        }
    });
});

app.listen(port, () => {
    console.log(`IEC 61850 сервер запущен на порту ${port}`);
});