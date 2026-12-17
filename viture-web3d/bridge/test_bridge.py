import threading
import unittest
from unittest.mock import Mock, patch

import viture_bridge as bridge


class CarinaTest(unittest.IsolatedAsyncioTestCase):
    async def test_pose_and_recenter(self):
        lib = Mock()
        lib.xr_device_provider_get_device_type.return_value = 2
        for func in (lib.xr_device_provider_set_dof_type_carina,
                     lib.xr_device_provider_initialize, lib.xr_device_provider_start,
                     lib.xr_device_provider_reset_origin_carina):
            func.return_value = 0
        reads = []

        def read(handle, pose, seconds, status):
            reads.append((threading.get_ident(), seconds))
            pose[:] = (1, 2, 3, 1, 0, 0, 0)
            return 0

        lib.xr_device_provider_get_gl_pose_carina.side_effect = read
        with patch.object(bridge.ctypes, 'CDLL', return_value=lib):
            source = bridge.VitureGlasses(pid=0x1104, dof6=False)
        self.addCleanup(source.close)
        lib.xr_device_provider_set_display_mode.assert_not_called()
        lib.xr_device_provider_set_dof_type_carina.assert_called_once_with(source.handle, 0)
        loop = bridge.asyncio.get_running_loop()
        with bridge.ThreadPoolExecutor(1) as worker:
            pose = await loop.run_in_executor(worker, source.poll)
            self.assertEqual(pose, ((0, 0, 0), (1, 0, 0, 0), 0))
            self.assertTrue(await loop.run_in_executor(worker, source.recenter))
        thread = reads[0][0]
        self.assertNotEqual(thread, threading.get_ident())
        self.assertEqual(reads, [(thread, 0.016), (thread, 0)])
        lib.xr_device_provider_reset_origin_carina.assert_called_once()
